import { Vector } from "./linear_algebra.js";

/** Linearly interpolates between two points a and b by a factor of t */
function lerp(a, b, t) {
	return [(1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]];
}

/** Returns the distance between two points */
function distance(a, b) {
	return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
}

/** Samples points along a curve and returns them as an array */
function sample(curve, sampleCount) {
	if (sample.cache[sampleCount] === undefined)
		sample.cache[sampleCount] = new Map();
	else if (sample.cache[sampleCount].has(curve))
		return sample.cache[sampleCount].get(curve);

	// Samples sampleCount equidistant points along a curve parametrized between 0 and 1.

	// First, naively get sampleCount points with equidistant t values, and
	// keep note of the arclength from the start of the curve to each point.
	let current = curve.at(0);
	let naivePoints = [current];
	let lengthCur = 0;
	let lengths = [lengthCur];
	let samplePoints = [];
	for (let t = 1; t <= sampleCount; t++) {
		let prev = current;
		current = curve.at(t / sampleCount);
		lengthCur += distance(prev, current);
		lengths.push(lengthCur);
		naivePoints.push(current);
	} // At this point, lengthCur approximates the total length of the curve.

	// sampleCountext, get sampleCount equidistant points by lerping between the points with the
	// closest length above and below a chosen target length. While these aren't truly equidistant,
	// they are approximately so, which is good enough for our purposes.
	for (let s = 0; s < sampleCount; s++) {
		let targetLength = (s / sampleCount) * lengthCur;
		let closestIndex = lengths.findIndex((j) => j > targetLength);
		closestIndex -= 1;
		let t =
			(targetLength - lengths[closestIndex]) /
			(lengths[closestIndex + 1] - lengths[closestIndex]);
		let point = lerp(
			naivePoints[closestIndex],
			naivePoints[closestIndex + 1],
			t
		);
		samplePoints.push(point);
	}

	sample.cache[sampleCount].set(curve, samplePoints);
	return samplePoints;
}
sample.cache = {};

/** Compares two curves by sampling points along them and checking if they are close enough */
function compare(curveA, curveB, sampleCount = 100, tol = 0.01) {
	let samplesA = sample(curveA, sampleCount);
	let samplesB = sample(curveB, sampleCount);

	let pointA = samplesA[0];
	let closestPoint = samplesB.reduce((closest, test) =>
		distance(pointA, test) < distance(pointA, closest) ? test : closest
	);

	// Wrap around the points so that the closest point is at index 0
	let k = samplesB.indexOf(closestPoint);
	for (let i = 0; i < k; i++) {
		samplesB.push(samplesB.shift());
	}

	// Check if points align when moving in same direction along their lists
	if (matchSamples(samplesA, samplesB, sampleCount, tol)) return true;

	// Check if the points align when moving in opposite directions along their lists
	samplesB.push(samplesB.shift());
	samplesB.reverse();

	return matchSamples(samplesA, samplesB, sampleCount, tol);
}

/** Checks if two lists of points are close enough to each other */
function matchSamples(samplesA, samplesB, sampleCount, tol) {
	for (let i = 0; i < sampleCount; i++) {
		if (distance(samplesA[i], samplesB[i]) > tol) {
			return false;
		}
	}
	return true;
}

/** A Bezier curve defined by four control points */
class BezierCurve {
	constructor(controls) {
		this.controls = controls;
	}

	/** Gets a point on the curve at parameter t (0 <= t <= 1) */
	at(t) {
		let p01 = lerp(this.controls[0], this.controls[1], t);
		let p12 = lerp(this.controls[1], this.controls[2], t);
		let p23 = lerp(this.controls[2], this.controls[3], t);
		let p012 = lerp(p01, p12, t);
		let p123 = lerp(p12, p23, t);
		return lerp(p012, p123, t);
	}

	/** Compares this curve with another curve */
	compare(other, sampleCount = 100, tol = 0.01) {
		return compare(
			new BezierSpline([this]),
			new BezierSpline([other]),
			sampleCount,
			tol
		);
	}

	/** Gets the midpoint of the curve's control points */
	getMidpoint(sampleCount = 100) {
		return getMidpoint(new BezierSpline([this]), sampleCount);
	}

	/** Applies a transformation to the curve */
	transform(transformation) {
		let newControls = [];
		for (let control of this.controls) {
			newControls.push(
				transformation.apply(new Vector(control)).components
			);
		}
		return new BezierCurve(newControls);
	}
}

/** A Bezier spline defined by multiple Bezier curves */
class BezierSpline {
	constructor(beziers) {
		this.beziers = beziers;
		this.curveCount = beziers.length;
	}

	/** Gets a point on the spline at parameter t (0 <= t <= 1) */
	at(t) {
		let i;
		if (t === 0) {
			i = 0;
		} else {
			t *= this.curveCount;
			i = Math.ceil(t) - 1;
		}
		let curve = this.beziers[i];
		return curve.at(t - i);
	}

	/** Compares this spline with another spline */
	compare(other, sampleCount = 100, tol = 0.01) {
		return compare(this, other, sampleCount, tol);
	}

	/** Gets the midpoint of the spline's control points */
	getMidpoint(sampleCount = 100) {
		return getMidpoint(this, sampleCount);
	}

	/** Applies a transformation to the spline */
	transform(transformation) {
		let newBeziers = [];
		for (let bezier of this.beziers) {
			newBeziers.push(bezier.transform(transformation));
		}
		return new BezierSpline(newBeziers);
	}
}

/** Gets the midpoint of a Bezier spline's control points */
function getMidpoint(spline, sampleCount = 100) {
	if (getMidpoint.cache.has(spline)) {
		return getMidpoint.cache.get(spline);
	}
	let total = [0, 0];
	for (let point of sample(spline, sampleCount)) {
		total[0] += point[0];
		total[1] += point[1];
	}
	let midpoint = new Vector(total).scale(1 / sampleCount);
	getMidpoint.cache.set(spline, midpoint);
	return midpoint;
}
getMidpoint.cache = new Map();

export { BezierCurve, BezierSpline };
