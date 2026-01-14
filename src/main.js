import { SVG } from "./util/parse_svg.js";
import { Vector } from "./util/linear_algebra.js";
import { getTranslations } from "./sym_tests/translations.js";
import { getRotation } from "./sym_tests/rotations.js";
import { getReflection } from "./sym_tests/reflections.js";
import { getGlide, IS_REFLECTION } from "./sym_tests/glides.js";
import { Rotation2d } from "./util/transformations.js";

const SYMMETRIES = {
    "r2": {
        type: "rotation",
        order: 2
    },
    "r3": {
        type: "rotation",
        order: 3
    },
    "r4": {
        type: "rotation",
        order: 4
    },
    "r6": {
        type: "rotation",
        order: 6
    },
    "m1": {
        type: "reflection",
        tangents: [[1, 0], [0, 1]]
    },
    "m2": {
        type: "reflection",
        tangents: [[1, 0], [0, 1]],
        both: true
    },
    "m1c": {
        type: "reflection",
        tangents: [[1, 1], [1, -1]]
    },
    "m2c": {
        type: "reflection",
        tangents: [[1, 1], [1, -1]],
        both: true
    },
    "m1s": {
        type: "reflection",
        tangents: [[1, 1/2]]
    },
    "g1": {
        type: "glide",
        tangents: [[1, 0], [0, 1]]
    },
    "g2": {
        type: "glide",
        tangents: [[1, 0], [0, 1]],
        both: true
    },
    "g1c": {
        type: "glide",
        tangents: [[1, 1], [1, -1]]
    },
    "g2c": {
        type: "glide",
        tangents: [[1, 1], [1, -1]],
        both: true
    },
    "g1s": {
        type: "glide",
        tangents: [[1, 1/2]]
    }
},
TREE = await Bun.file("./sym_tests/tree.json").json(),
ROT90 = new Rotation2d(Math.PI / 2);

function groupSVG(string, tol = 0.01) {
    let splines = new SVG(string).toBeziers(),
        lattice = getTranslations(splines, tol),
        tree = TREE[lattice.getType(tol)],
        present = [],
        absent = [];
    while (typeof tree !== "string") {
        let symmetry = SYMMETRIES[tree.symmetry],
            isPresent = false;
        switch (symmetry.type) {
            case "rotation":
                isPresent = getRotation(splines, lattice, symmetry.order, tol)
                break;
            case "reflection":
                if (symmetry.both) {
                    isPresent = symmetry.tangents.every((normal) =>
                        getReflection(splines, lattice.vector(ROT90.apply(new Vector(normal))), tol)
                    );
                } else {
                    isPresent = symmetry.tangents.some((normal) =>
                        getReflection(splines, lattice.vector(ROT90.apply(new Vector(normal))), tol)
                    );
                }
                break;
            case "glide":
                if (symmetry.both) {
                    isPresent = symmetry.tangents.every((normal) =>
                        getGlide(splines, lattice.vector(ROT90.apply(new Vector(normal))), tol)
                    );
                } else {
                    isPresent = symmetry.tangents.some((normal) =>
                        getGlide(splines, lattice.vector(ROT90.apply(new Vector(normal))), tol)
                    );
                }
                break;
            default:
                throw new Error(`Unknown symmetry type: ${symmetry.type}`);
        }
        if (isPresent) {
            present.push(tree.symmetry);
            tree = tree.present;
        } else {
            absent.push(tree.symmetry);
            tree = tree.absent;
        }
    }
    return tree;
}

export { groupSVG };
