/*
 * Rewrites the module's extended syntax into formulas that Foundry's own roll grammar accepts. The result is a string,
 * Foundry still does the actual parsing.
 *
 * After changing this file, run `npm run grammar` to regenerate grammar.mjs.
 */
{{
  const funcMap = {
    /* Math */
    "**": "pow",

    /* Logic */
    "||": "or",
    "?:": "or",
    "&&": "and",
    "!": "not",

    /* Comparison */
    "=": "eq",
    "==": "eq",
    "===": "eq",
    "!=": "neq",
    "!==": "neq",
    "<": "lt",
    ">": "gt",
    "<=": "lte",
    ">=": "gte",

    /* Bitwise Operations */
    "~": "bitFlip",
    "|": "bitOr",
    "^": "bitXOr",
    "&": "bitAnd",
    "<<": "leftShift",
    ">>": "rightShift",
    ">>>": "unsignedRightShift"
  };

  /* Left-associative operators that Foundry doesn't know, turned into nested function calls */
  function toFunctions(head, tail) {
    return tail.reduce((result, [op, term]) => `${funcMap[op]}(${result}, ${term})`, head);
  }

  /* Operators that Foundry handles natively, including their precedence */
  function toNative(head, tail) {
    return tail.reduce((result, [op, term]) => `${result} ${op} ${term}`, head);
  }

  /* Everything in a formula that may contain the name of a let binding without referring to it, or the name itself */
  const namePattern = name => new RegExp(
    String.raw`\[[^[\]]*]|ᚖ[^ᚖ]+ᚖ|@{[-.\w]+}|@[-.\w]+|(?<![\w.])${name}(?![\w.(])`, "g");

  /*
   * Bindings are prefixed with an underscore, as Foundry would read names such as "damage" as a die.
   * The prefix also lets us recognize them when the formula is evaluated.
   */
  function toBinding(name, body, error) {
    // Star Wars FFG reads words without a digit as a series of dice
    const binding = name.startsWith("_0") ? name : "_0" + name;
    if (body.includes(`let(${binding},`)) error(`"${name}" is already defined`);
    return [binding, body.replace(namePattern(name), match => match === name ? binding : match)];
  }

  /* Foundry doesn't allow these characters in modifiers, so they are swapped for their fullwidth variants */
  function encodeArgument(term) {
    return "⟦" + term.replace(/[(){}[\]$+\-*\/,]/g, char => String.fromCharCode(char.charCodeAt(0) + 0xFEE0))
      .replaceAll(" ", "␣") + "⟧";
  }
}}

Formula = _ @Argument _

/* A complete formula, function argument, pool entry or content of a parenthetical */
Argument = @Expression &ArgumentEnd / @RawString &ArgumentEnd

ArgumentEnd = _ ([,)}] / !.)

/* === Operators, from lowest to highest precedence === */
Expression = condition:IfNull branches:(_ "?" _ @Expression _ ":" _ @Expression)? {
  return branches ? `ifThenElse(${[condition, ...branches].join(", ")})` : condition;
}

/* Right-associative, so that every nullable operand ends up as the first argument of an ifNull */
IfNull = head:Or tail:(_ "??" _ @IfNull)? {
  return tail ? `ifNull(${head}, ${tail})` : head;
}

Or = head:And tail:(_ @("||" / "?:") _ @And)* { return toFunctions(head, tail); }

And = head:BitOr tail:(_ @"&&" _ @BitOr)* { return toFunctions(head, tail); }

BitOr = head:BitXOr tail:(_ @$("|" !"|") _ @BitXOr)* { return toFunctions(head, tail); }

BitXOr = head:BitAnd tail:(_ @"^" _ @BitAnd)* { return toFunctions(head, tail); }

BitAnd = head:Equality tail:(_ @$("&" !"&") _ @Equality)* { return toFunctions(head, tail); }

Equality = head:Relation tail:(_ @$("="|1..3| / "!" "="|1..2|) _ @Relation)* { return toFunctions(head, tail); }

Relation = head:Shift tail:(_ @$("<=" / ">=" / "<" !"<" / ">" !">") _ @Shift)* { return toFunctions(head, tail); }

Shift = head:Additive tail:(_ @("<<" / ">>>" / ">>") _ @Additive)* { return toFunctions(head, tail); }

Additive = head:Multiplicative tail:(_ @("+" / "-") _ @Multiplicative)* { return toNative(head, tail); }

Multiplicative = head:Power tail:(_ @$("*" !"*" / "/" / "%") _ @Power)* { return toNative(head, tail); }

/* Right-associative */
Power = base:Unary exponent:(_ "**" _ @Power)? {
  return exponent ? `pow(${base}, ${exponent})` : base;
}

Unary = sign:Sign term:(PrefixOperation / Term) { return sign + term; }

PrefixOperation = op:[!~] _ term:Unary { return `${funcMap[op]}(${term})`; }

Sign = signs:(@[-+] _)* {
  return signs.filter(sign => sign === "-").length % 2 ? "-" : "";
}

/* === Terms === */
Term = DicePool / DiceRoll / FlavoredFunction / VariableTerm / FlavoredNumber / FlavoredParenthetical / String

DicePool = "{" _ head:Argument tail:ExtraArgument* _ "}" mod:Modifier? flavor:flavor? {
  return `{${[head, ...tail].join(", ")}}${mod ?? ""}${flavor ?? ""}`;
}

DiceRoll = dice:(CountedDice / UncountedDice) mod:Modifier? flavor:flavor? {
  return dice + (mod ?? "") + (flavor ?? "");
}

CountedDice = count:(TermHead / variable) d:"d"i faces:(DiceFaces / [a-z]i) { return count + d + faces; }

/* A letter is only a denomination (dF, dC) if it stands alone, otherwise this is some word starting with a d */
UncountedDice = d:"d"i faces:(DiceFaces / @[a-z]i ![a-z0-9._]i) { return d + faces; }

DiceFaces = Parenthetical / _ @Numerical / variable

/* Foundry only accepts parentheticals and numbers as dice count, so functions need to be wrapped */
TermHead = func:Function { return `(${func})`; } / Parenthetical / Numerical

/* Variables are replaced textually, so they can complete the term in front of them, e.g. 2@scale.monk.die */
VariableTerm = head:TermHead? variables:variable+ mod:Modifier? flavor:flavor? {
  return (head ?? "") + variables.join("") + (mod ?? "") + (flavor ?? "");
}

FlavoredFunction = func:Function flavor:flavor? { return func + (flavor ?? ""); }

/* let(name, value, body) */
Function = Let / name:functionName "(" _ args:(head:Argument tail:ExtraArgument* { return [head, ...tail]; })? _ ")" {
  return `${name}(${(args ?? []).join(", ")})`;
}

Let = "let(" _ name:bindingName _ "," _ value:Argument _ "," _ body:Argument _ ")" {
  const [binding, boundBody] = toBinding(name, body, error);
  return `let(${binding}, ${value}, ${boundBody})`;
}

ExtraArgument = _ "," _ @Argument

FlavoredParenthetical = term:Parenthetical flavor:flavor? { return term + (flavor ?? ""); }

/* Redundant nested parentheses are collapsed */
Parenthetical = "(" _ @Parenthetical _ ")" / "(" _ term:Argument _ ")" { return `(${term})`; }

FlavoredNumber = number:Numerical flavor:flavor? ![0-9a-z._]i { return number + (flavor ?? ""); }

Numerical = $([0-9]+ ("." [0-9]+)?) / "." decimals:$[0-9]+ { return "0." + decimals; }

String = term:(replacedData / plainString) flavor:flavor? { return term + (flavor ?? ""); }

/* Fallback for strings that contain operator characters, such as foo:bar. Only used if they are the whole argument. */
RawString = term:rawString flavor:flavor? { return term + (flavor ?? ""); }

/* === Terminals === */
replacedData = $("ᚖ" [^ᚖ]+ "ᚖ") / $("$" [^$]+ "$")
plainString = $(!"@" [^ (){}[\]$ᚖ,+\-*%/<>=?:]+)
rawString = $(!"@" [^ (){}[\]$ᚖ,+\-*%/]+)

/* Has to start with a letter, so that 1d6>3 is a comparison */
Modifier "Roll Modifier" = head:$(variable / [a-z]i / "!" !"=") tail:(calculatedArgument / $modifierPart)* {
  return head + tail.join("");
}
modifierPart = variable / "!" !"=" / [^ (){}[\]$+\-*/,%&|^?:!@]

/* Calculated before Foundry parses the formula, see modifierArguments.mjs */
calculatedArgument = "(" _ term:Argument _ ")" { return encodeArgument(term); }

flavor "Roll Flavor" = $("[" [^[\]]* "]")
functionName "Function Name" = $([a-z$_]i [a-z0-9$_]i*)
bindingName "Name" = $(!("d"i [0-9]) [a-z_]i [a-z0-9_]i*)
variable "Variable" = $("@{" [-.a-z0-9_]i+ "}") / $("@" [a-z0-9_]i [0-9a-z._]i* ("-" [a-z_.]i [0-9a-z._]i*)*)

_ "Whitespace" = [ ]*
