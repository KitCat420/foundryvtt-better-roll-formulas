export default function degrees(total, target, step = 1) {
    // Rounded down, so that missing the target by less than a full step is still -1
    return Math.floor((total - target) / step);
}
