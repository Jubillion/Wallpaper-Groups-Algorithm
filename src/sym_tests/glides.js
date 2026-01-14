import { areEquivalent, getClasses } from "./translations.js";
import { Reflection, Glide2d } from "../util/transformations.js";

// First, we get pairs of equivalence classes that might be made to match after a glide
// with some translation/direction. These pairs are exclusive of each other. The classes
// are the same as those from `translations.js`.
/** Gets pairs of of candidate classes that might be made to match after a glide within a
 * given tolerance and normal vector
 */
function getCandidates(splines, normal, tol = 0.01) {
	let unpaired = getClasses(splines, tol).classes.map((c) =>
			Array.from(c.keys())
		),
		candidates = [],
		reflect = new Reflection(normal);
	let pair = [];
	while (unpaired.length > 0) {
		pair = [unpaired.pop()];
		let found = false;
		for (let i = 0; i < unpaired.length; i++) {
			let eqClass = unpaired[i];
			let ref = eqClass[0].transform(reflect);
			if (areEquivalent(pair[0][0], ref, tol)) {
				pair.push(eqClass);
				unpaired.splice(i, 1);
				found = true;
				break;
			}
		}
		if (found) candidates.push(pair);
		else return [];
	}
	return candidates;
}

// Next, we iterate over one of the pairs and look for one that yields a valid glide symmetry for
// the entire wallpaper.
/** Returned by `getGlide` if a glide ends up being a reflection */
const IS_REFLECTION = Symbol("is reflection");
/** Finds if a glide symmetry exists among a list of Bezier splines within a given tolerance
 * and normal vector
 */
function getGlide(splines, normal, tol = 0.01) {
	let candidates = getCandidates(splines, normal, tol),
		smallestPair = candidates.reduce(
			(prev, curr) =>
				curr[0].length + curr[1].length <
				prev[0].length + prev[1].length
					? curr
					: prev,
			[{length: Infinity}, {length: Infinity}]
		);
	if (candidates.length === 0) return false;
	return checkPair(candidates, smallestPair, normal, tol);
}

// For the smallest pair, we generate all combinations of picking one element from each class in the
// pair. If one of them yields a valid glide symmetry for the entire wallpaper, we return
// true.
/** Checks if a pair of equivalence classes yields a valid glide symmetry for the wallpaper */
function checkPair(pairs, pair, normal, tol = 0.01) {
	let [classA, classB] = pair,
		splineA = classA[0];
	for (let splineB of classB) {
		let midpoint = splineA
				.getMidpoint()
				.plus(splineB.getMidpoint())
				.scale(0.5),
			magnitude = new Reflection(normal, midpoint)
				.apply(splineA.getMidpoint())
				.plus(splineB.getMidpoint().scale(-1)).magnitude,
			glide1 = new Glide2d(magnitude, normal, midpoint),
			glide2 = new Glide2d(-magnitude, normal, midpoint);
		let works = true;
		for (let test of pairs) {
			let ref1 = glide1.apply(test[0][0].getMidpoint()).scale(-1),
				ref2 = glide2.apply(test[0][0].getMidpoint()).scale(-1);
			if (
				!test[1].some(
					(s) =>
						s.getMidpoint().plus(ref1).magnitude <= tol ||
						s.getMidpoint().plus(ref2).magnitude <= tol
				)
			) {
				works = false;
				break;
			};
		}
		if (!works) continue;
		return true;
	}
	return false;
}

export { getGlide, IS_REFLECTION };
