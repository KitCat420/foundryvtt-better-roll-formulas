export default function tier(value, ...thresholds) {
    return thresholds.filter((threshold) => value >= threshold).length;
}
