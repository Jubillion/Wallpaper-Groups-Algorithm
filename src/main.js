import { SVG } from "./util/parse_svg.js";
import { Vector } from "./util/linear_algebra.js";
import { getTranslations } from "./sym_tests/translations.js";
import { getRotation } from "./sym_tests/rotations.js";
import { getReflection } from "./sym_tests/reflections.js";
import { getGlide } from "./sym_tests/glides.js";
import { Rotation2d } from "./util/transformations.js";
import { SYMMETRIES } from "./sym_tests/symmetries.js";

let file;

try {
	// Bun
	file = Bun.file("./src/sym_tests/tree.json");
} catch {
	try {
		// Web
		file = await fetch("./src/sym_tests/tree.json");
	} catch {
		// Node.js
		const { readFile } = await import("node:fs/promises");
		const data = await readFile(
			new URL("./sym_tests/tree.json", import.meta.url),
			"utf8",
		);
		file = { json: async () => JSON.parse(data) };
	}
}

const TREE = await file.json(),
	ROT90 = new Rotation2d(Math.PI / 2);

function groupSVG(string, tol = 0.01) {
	let splines = new SVG(string).toBeziers(),
		lattice = getTranslations(splines, tol),
		tree = TREE[lattice.getType(tol)];
	while (typeof tree !== "string") {
		let symmetry = SYMMETRIES[tree.symmetry],
			present = false;
		switch (symmetry.type) {
			case "rotation":
				present = getRotation(splines, lattice, symmetry.order, tol);
				break;
			case "reflection":
				if (symmetry.both) {
					present = symmetry.tangents.every((tangent) =>
						getReflection(
							splines,
							ROT90.apply(lattice.vector(new Vector(tangent))),
							tol,
						),
					);
				} else {
					present = symmetry.tangents.some((tangent) =>
						getReflection(
							splines,
							ROT90.apply(lattice.vector(new Vector(tangent))),
							tol,
						),
					);
				}
				break;
			case "glide":
				if (symmetry.both) {
					present = symmetry.tangents.every((tangent) =>
						getGlide(
							splines,
							ROT90.apply(lattice.vector(new Vector(tangent))),
							lattice,
							tol,
						),
					);
				} else {
					present = symmetry.tangents.some((tangent) =>
						getGlide(
							splines,
							ROT90.apply(lattice.vector(new Vector(tangent))),
							lattice,
							tol,
						),
					);
				}
				break;
			default:
				throw new Error(`Unknown symmetry type: ${symmetry.type}`);
		}
		if (present) {
			tree = tree.present;
		} else {
			tree = tree.absent;
		}
	}
	return tree;
}

export { groupSVG };
