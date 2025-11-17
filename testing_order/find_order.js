let groups = await Bun.file("./testing_order/groups.json").json();
let symmetries = {
	oblique: {},
	rectangular: {},
	rhombic: {},
	square: {},
	hexagonal: {},
};
let tree = {
	oblique: {},
	rectangular: {},
	rhombic: {},
	square: {},
	hexagonal: {},
};

/** Sort groups into symmetries */
for (let group in groups) {
	for (let shape of groups[group].cell) {
		if (!symmetries[shape].count) symmetries[shape].count = 1;
		else symmetries[shape].count++;
		for (let symmetry of groups[group].symmetries) {
			if (!symmetries[shape][symmetry]) symmetries[shape][symmetry] = [group];
			else symmetries[shape][symmetry].push(group);
		}
		symmetries[shape]["shape"] = shape;
	}
}
console.log(symmetries);

/** Build trees of symmetries */
for (let shape in symmetries) {
	tree[shape] = optimizeRecursively(symmetries[shape]);
}
Bun.write("./testing_order/tree.json", JSON.stringify(tree, null, 4));

function optimizeRecursively(symmetries) {
	// Choose which symmetry to test first. This is the one that is closest to splitting the remaining groups in half.
	let best = findBest(symmetries);
	let filteredGroups = [];
	let newSymmetries = {};
	let treeOut = {};

	// Base case: if only one group remains, return it
	if (symmetries.count === 1)
		return getGroup(symmetries.present, symmetries.absent, symmetries["shape"]);

	treeOut["symmetry"] = best.symmetry;

	// Build the "present" branch
	for (let symmetry in symmetries) {
		if (
			["count", best.symmetry, "shape", "present", "absent"].includes(symmetry)
		)
			continue;
		filteredGroups = symmetries[symmetry].filter((group) =>
			symmetries[best.symmetry].includes(group)
		);
		if (filteredGroups.length > 0) {
			newSymmetries[symmetry] = filteredGroups;
		}
	}
	if (!symmetries.present) symmetries.present = [];
	if (!symmetries.absent) symmetries.absent = [];
	newSymmetries.present = [...symmetries.present];
	newSymmetries.absent = [...symmetries.absent];
	newSymmetries["shape"] = symmetries["shape"];
	newSymmetries.present.push(best.symmetry);
	newSymmetries["count"] = best.present;
	treeOut["present"] = optimizeRecursively(newSymmetries);

	// Build the "absent" branch
	newSymmetries = {};
	for (let symmetry in symmetries) {
		if (
			["count", best.symmetry, "shape", "present", "absent"].includes(symmetry)
		)
			continue;
		filteredGroups = symmetries[symmetry].filter(
			(group) => !symmetries[best.symmetry].includes(group)
		);
		if (filteredGroups.length > 0) {
			newSymmetries[symmetry] = filteredGroups;
		}
	}
	if (!symmetries.present) symmetries.present = [];
	if (!symmetries.absent) symmetries.absent = [];
	newSymmetries.present = [...symmetries.present];
	newSymmetries.absent = [...symmetries.absent];
	newSymmetries["shape"] = symmetries["shape"];
	newSymmetries.absent.push(best.symmetry);
	newSymmetries["count"] = best.absent;
	treeOut["absent"] = optimizeRecursively(newSymmetries);

	return treeOut;
}

function getGroup(present = [], absent = [], shape) {
	for (let group in groups) {
		let groupSymmetries = groups[group].symmetries;
		let hasPresent = present.every((symmetry) =>
			groupSymmetries.includes(symmetry)
		);
		let hasAbsent = absent.every(
			(symmetry) => !groupSymmetries.includes(symmetry)
		);
		let hasShape = groups[group].cell.includes(shape);
		if (hasPresent && hasAbsent && hasShape)
			return group;
	}
	return "N/A";
}

function findBest(symmetries) {
	let best = { score: Infinity };
	for (let symmetry in symmetries) {
		if (["count", "shape", "present", "absent"].includes(symmetry)) continue;
		if (distFromHalf(symmetries[symmetry], symmetries.count) < best.score) {
			best.score = distFromHalf(symmetries[symmetry], symmetries.count);
			best.symmetry = symmetry;
			best.present = symmetries[symmetry].length;
			best.absent = symmetries.count - symmetries[symmetry].length;
		}
	}
	return best;
}

function distFromHalf(test, total) {
	return Math.abs(test.length - total / 2);
}
