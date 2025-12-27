import { Vector, Lattice2 } from "../util/linear_algebra.js";
import { Translation } from "../util/transformations.js";

// First, let's define an equivalence relation between two Bezier splines.
// We'll say they're equivalent if they can be made to match after a
// translation.
/** Checks if two Bezier splines are equivalent under translation within a given tolerance */
function areEquivalent(splineA, splineB, tol = 0.01) {
	let midpointA = getMidpoint(splineA),
		midpointB = getMidpoint(splineB),
		translation = new Translation(midpointA.plus(midpointB.scale(-1)));
	return splineA.compare(splineB.transform(translation), 100, tol);
}

// Now, we use this relation to separate the Beziers into equivalence classes.
/** Separates Bezier splines into equivalence classes under translation within a given tolerance */
function getClasses(splines, tol = 0.01) {
	let references = [],
		classes = [],
		midpoints = [];
	for (let spline of splines) {
		let found = false;
		for (let i = 0; i < references.length; i++) {
			if (areEquivalent(spline, references[i], tol)) {
				classes[i].add(spline);
				midpoints[i].push(getMidpoint(spline));
				found = true;
				break;
			}
		}
		if (!found) {
			references.push(spline);
			classes.push(new Set([spline]));
			midpoints.push([getMidpoint(spline)]);
		}
	}
	return [classes, midpoints];
}

// Now, choose the smallest equivalence class and use it to find the translations.
// Return the lattice from the translation vectors.
/** Finds translation symmetries among a list of Bezier splines within a given tolerance */
function getTranslations(splines, tol = 0.01) {
	let [classes, midpoints] = getClasses(splines, tol),
		smallestClass = classes.reduce(
			(a, b, i) => (classes[a].size <= b.size ? a : i),
			0
		),
		translations = [],
		basis = [],
		reference = midpoints[smallestClass][0].scale(-1);
	smallestClass = midpoints.splice(smallestClass, 1)[0];
	for (let i = 1; i < smallestClass.length; i++) {
		let vec = smallestClass[i].plus(reference),
			matched = false;
		for (let group of translations) {
			if (areParallel(vec, group[0])) {
				matched = true;
				group.push(vec);
			}
		}
		if (!matched) translations.push([vec]);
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
		if (basis.length >= 2) break;
	}
	if (basis.length < 2)
		throw new Error("Could not find two independent translations.");
	return new Lattice2(...basis);
}

/** Checks if a translation works for the entire wallpaper */
function checkTranslation(midpoints, translation, tol = 0.01) {
	let works = true;
	for (let points of midpoints) {
		for (let point of points) {
			if (
				!points.some(
					(p) =>
						point.plus(translation).plus(p.scale(-1)).magnitude <=
						tol
				)
			)
				if (
					!points.some(
						(p) =>
							point.plus(translation.scale(-1)).plus(p.scale(-1))
								.magnitude <= tol
					)
				) {
					works = false;
					break;
				}
		}
		if (!works) break;
	}
	return works;
}

/** Gets the midpoint of a Bezier spline */
function getMidpoint(spline) {
	if (getMidpoint.cache.has(spline)) {
		return getMidpoint.cache.get(spline);
	}
	let total = [0, 0],
		pointCount = 0;
	for (let bezier of spline.beziers) {
		for (let point of bezier.controls) {
			total[0] += point[0];
			total[1] += point[1];
			pointCount++;
		}
	}
	let midpoint = new Vector([total[0] / pointCount, total[1] / pointCount]);
	getMidpoint.cache.set(spline, midpoint);
	return midpoint;
}
getMidpoint.cache = new Map();

/** Checks if two vectors are parallel within a given tolerance */
function areParallel(vecA, vecB, tol = 1e-6) {
	return (
		Math.abs(Math.abs(vecA.dot(vecB)) - vecA.magnitude * vecB.magnitude) <=
		tol
	);
}

export { getClasses, getTranslations };
