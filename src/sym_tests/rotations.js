import { areEquivalent, getClasses } from "./translations.js";
import { Rotation2d } from "../util/transformations.js";

// First, we get groups of equivalence classes that might be made to match after a rotation
// about some center point. These groups are exclusive of each other. The classes are the same
// as those from `translations.js`.
/** Gets groups of of candidate classes that might be made to match after a rotation within a
 * given tolerance and order of rotation
 */
function getCandidates(splines, order, tol = 0.01) {
	let ungrouped = getClasses(splines, tol).classes.map((c) =>
			Array.from(c.keys())
		),
		candidates = [],
		rotations = allRotationsOrder(order),
		group = [];
	while (ungrouped.length > 0) {
		group = [ungrouped.pop()];
		let found = false;
		for (let i = 0; i < order - 1; i++) {
			found = false;
			for (let eqClass of ungrouped) {
				let ref = eqClass[0].transform(rotations[i]);
				if (areEquivalent(group[0][0], ref, tol)) {
					group.push(eqClass);
					ungrouped.splice(ungrouped.indexOf(eqClass), 1);
					found = true;
					break;
				}
			}
			if (!found) break;
		}
		if (found) candidates.push(group);
		else return []
	}
	return candidates;
}

//--------------------[FIX]--------------------
// You only need to test A SINGLE group
// (choose the smallest group to minimize computation)
// Make sure it works for THE ENTIRE wallpaper

// Next, we iterate over the groups and look for one that yields a valid rotation symmetry for
// the entire wallpaper.
/** Finds if a rotation symmetry of a given order exists among a list of Bezier splines within
 * a given tolerance
 */
function getRotation(splines, lattice, order, tol = 0.01) {
	let candidates = getCandidates(splines, order, tol);
	for (let group of candidates) {
		if (checkGroup(group, order, tol)) {
			return true;
		}
	}
	return false;
}

// For each group, we generate all combinations of picking one element from each class in the
// group. If one of them yields a valid rotation symmetry for the entire wallpaper, we return
// true for the rotation symmetry existing.
/** Finds if a group has a rotation symmetry of a given order and tolerance */
function checkGroup(group, order, tol) {
	let combinations = new SetProduct(...group);
	for (let combination of combinations) {
		let centers = combination.map((spline) => spline.getMidpoint()),
			center = centers.reduce((a, b) => a.plus(b)).scale(1 / order);
		let rotation = rotationOrder(order, center);
		if (
			centers.every(
				(midpoint, i) =>
					rotation
						.apply(midpoint)
						.scale(-1)
						.plus(centers[(i - 1 + order) % order]).magnitude <= tol
			)
		)
			return true;
	}
	return false;
}

/** Creates a Rotation2d object using a rotation's order */
function rotationOrder(order, center = null) {
	return new Rotation2d((2 * Math.PI) / order, center);
}

/** Generates all (non-identity) rotations of a given order */
function allRotationsOrder(order, center = null) {
	const rotation = rotationOrder(order, center);
	let rotations = [rotation];
	for (let i = 0; i < order - 2; i++) {
		rotations.push(rotations[i].then(rotation));
	}
	return rotations;
}

/** Generates the product of multiple sets */
class SetProduct extends Iterator {
	constructor(...sets) {
		super();
		this.sets = sets;
		this.lengths = sets.map((s) => s.length);
		this.length = this.lengths.reduce((a, b) => a * b, 1);
	}

	sets = null;
	lengths = null;
	length = null;
	idx = -1;

	next() {
		this.idx++;
		if (this.idx >= this.length) return { done: true };
		let combination = [],
			remainder = this.idx;
		for (let i = 0; i < this.sets.length; i++) {
			let index = remainder % this.lengths[i];
			remainder = Math.floor(remainder / this.lengths[i]);
			combination.push(this.sets[i][index]);
		}
		return { done: false, value: combination };
	}
}

export { getRotation };
