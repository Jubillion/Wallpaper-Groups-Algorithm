import { Vector, Lattice2 } from "../util/linear_algebra.js";
import { Translation, Rotation2d } from "../util/transformations.js";

// First, let's define an equivalence relation between two Bezier splines.
// We'll say they're equivalent if they can be made to match after a
// translation.
/** Checks if two Bezier splines are equivalent under translation within a given tolerance */
function areEquivalent(splineA, splineB, tol = 0.01) {
	let midpointA = splineA.getMidpoint(),
		midpointB = splineB.getMidpoint(),
		translation = new Translation(midpointA.plus(midpointB.scale(-1)));
	return splineA.compare(splineB.transform(translation), 100, tol);
}

// Now, we use this relation to separate the Beziers into equivalence classes.
/** Separates Bezier splines into equivalence classes under translation within a given tolerance */
let classesCache = new Map();
function getClasses(splines, tol = 0.01) {
	if (classesCache.has(splines)) return classesCache.get(splines);
	let references = [],
		classes = [],
		midpoints = [];
	for (let spline of splines) {
		let found = false;
		for (let i = 0; i < references.length; i++) {
			if (areEquivalent(spline, references[i], tol)) {
				classes[i].add(spline);
				midpoints[i].push(spline.getMidpoint());
				found = true;
				break;
			}
		}
		if (!found) {
			references.push(spline);
			classes.push(new Set([spline]));
			midpoints.push([spline.getMidpoint()]);
		}
	}
	classesCache.set(splines, {classes, midpoints});
	return {classes, midpoints};
}

// Next, choose the smallest equivalence class and use it to find the translations.
// Return the lattice from the translation vectors.
/** Finds translation symmetries among a list of Bezier splines within a given tolerance */
function getTranslations(splines, tol = 0.01) {
	let {classes, midpoints} = getClasses(splines, tol),
		smallestClass = classes.reduce(
			(a, b, i) => (classes[a].size <= b.size ? a : i),
			0
		),
		translations = [],
		basis = [],
		reference = midpoints[smallestClass][0].scale(-1);
	smallestClass = midpoints.splice(smallestClass, 1)[0];

	// Get the translation vectors between midpoints in the smallest class and group
	// them by direction
	for (let i = 1; i < smallestClass.length; i++) {
		let vec = smallestClass[i].plus(reference),
			matched = false;
		for (let group of translations) {
			if (areParallel(vec, group[0]) && vec.magnitude > 0) {
				matched = true;
				group.push(vec);
			}
		}
		if (!matched && vec.magnitude > 0) translations.push([vec]);
	}
	translations.forEach((group) =>
		group.sort((a, b) => a.magnitude - b.magnitude)
	);

	for (let group of translations) {
		for (let translation of group) {
			if (checkTranslation(midpoints, translation, tol)) {
				basis.push(translation);
				break;
			}
		}
	}
	basis.sort((a, b) => a.magnitude - b.magnitude);
	if (basis.length < 2)
		throw new Error("Could not find two independent translations.");
	return new Lattice2(basis[0], basis[1]).reduce();
}

/** Checks if a translation works for the entire wallpaper */
function checkTranslation(midpoints, translation, tol = 0.01) {
	const ROT90 = new Rotation2d(Math.PI / 2),
		candidateLattice = new Lattice2(translation, ROT90.apply(translation));

	// Get a central "strip" of points to check against
	let centrals = [],
		peripherals = [];
	for (let group of midpoints) {
		centrals.push([]);
		peripherals.push([]);
		for (let point of group) {
			if (
				candidateLattice.coords(point).components[0] >= 0 &&
				candidateLattice.coords(point).components[0] < 1
			)
				centrals[centrals.length - 1].push(point);
			else peripherals[peripherals.length - 1].push(point);
		}
	}

	// Check that every peripheral point maps to a central point
	for (let g = 0; g < midpoints.length; g++) {
		for (let point of peripherals[g]) {
			let works = false;
			point = point.scale(-1);
			for (let ref of centrals[g]) {
				let coord = candidateLattice.coords(point.plus(ref))
					.components[0];
				if (Math.abs(coord - Math.round(coord)) <= tol) {
					works = true;
					break;
				}
			}
			if (!works) return false;
		}
	}
	return true;
}

/** Checks if two vectors are parallel within a given tolerance */
function areParallel(vecA, vecB, tol = 1e-6) {
	return (
		Math.abs(Math.abs(vecA.dot(vecB)) - vecA.magnitude * vecB.magnitude) <=
		tol
	);
}

export { areEquivalent, getClasses, getTranslations };
