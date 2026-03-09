const SYMMETRIES = {
    r2: {
        type: "rotation",
        order: 2,
    },
    r3: {
        type: "rotation",
        order: 3,
    },
    r4: {
        type: "rotation",
        order: 4,
    },
    r6: {
        type: "rotation",
        order: 6,
    },
    m1: {
        type: "reflection",
        tangents: [
            [1, 0],
            [0, 1],
        ],
    },
    m2: {
        type: "reflection",
        tangents: [
            [1, 0],
            [0, 1],
        ],
        both: true,
    },
    m1c: {
        type: "reflection",
        tangents: [
            [1, 1],
            [1, -1],
        ],
    },
    m2c: {
        type: "reflection",
        tangents: [
            [1, 1],
            [1, -1],
        ],
        both: true,
    },
    m1s: {
        type: "reflection",
        tangents: [[1 / 2, -1]],
    },
    g1: {
        type: "glide",
        tangents: [
            [1, 0],
            [0, 1],
        ],
    },
    g2: {
        type: "glide",
        tangents: [
            [1, 0],
            [0, 1],
        ],
        both: true,
    },
    g1c: {
        type: "glide",
        tangents: [
            [1, 1],
            [1, -1],
        ],
    },
    g2c: {
        type: "glide",
        tangents: [
            [1, 1],
            [1, -1],
        ],
        both: true,
    },
    g1s: {
        type: "glide",
        tangents: [[1 / 2, -1]],
    },
};

export { SYMMETRIES };