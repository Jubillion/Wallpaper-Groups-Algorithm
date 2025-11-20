import { BezierCurve, BezierSpline } from "./beziers.js";

/** Used to convert between SVG strings and BezierSplines
 * Most, but not all, SVG elements are supported. See toBeziers() for details.
 */
class SVG {
	constructor(svgString) {
		if (typeof svgString !== "string" || !svgString)
			throw new TypeError("SVG constructor requires a string argument");

		this.string = svgString.replace(/\s+/g, " ").trim();
		this.parse();
	}

	string = "N/A";
	dom = {};

	toString() {
		return this.string;
	}

	/** Parses the SVG string into this.dom
	 * Automatically runs at construction
	 */
	parse() {
		this.dom = {};
		const tags = this.string.match(/<[^>]+>/g);

		// Separate tags into start tags, end tags, and self-closing tags
		let starts = tags.filter(
				(tag) => !tag.startsWith("</") && !tag.endsWith("/>")
			),
			ends = tags.filter((tag) => tag.startsWith("</")).reverse(),
			selfClosing = tags.filter((tag) => tag.endsWith("/>"));

		// Verify that the structure is valid
		if (starts.length !== ends.length)
			throw new Error("Invalid input SVG string");
		for (let i = 0; i < starts.length; i++)
			if (starts[i].slice(1).split(" ")[0] !== ends[i].slice(2, -1))
				throw new Error("Invalid input SVG string");

		// Convert to sets for O(1) lookups
		starts = new Set(starts);
		ends = new Set(ends);
		selfClosing = new Set(selfClosing);

		// Create the DOM tree structure from the tags
		let stack = [this.dom];
		for (let tag of tags) {
			if (starts.has(tag)) {
				// Update with new element
				const tagName = tag.slice(1, -1).trim().split(" ")[0],
					parent = stack[stack.length - 1];
				if (!parent.children) parent.children = [];
				parent.children.push({ tag: tagName });
				stack.push(parent.children[parent.children.length - 1]);

				// Add attributes
				let attributes = tag.match(/\w+=["'][^"']*["']/g) ?? [];
				if (attributes.length > 0) stack[stack.length - 1].attributes = {};
				for (let attribute of attributes) {
					let [attrName, attrVal] = attribute.split("=");
					stack[stack.length - 1].attributes[attrName] = attrVal.slice(1, -1);
				}
			}
			if (ends.has(tag)) stack.pop();
			if (selfClosing.has(tag)) {
				// Same as start tag but without pushing to stack
				const tagName = tag.slice(1, -2).trim().split(" ")[0],
					parent = stack[stack.length - 1];
				if (!parent.children) parent.children = [];
				parent.children.push({ tag: tagName });

				// Add attributes
				let attributes = tag.match(/\w+=["'][^"']*["']/g) ?? [];
				if (attributes.length > 0)
					parent.children[parent.children.length - 1].attributes = {};
				for (let attribute of attributes) {
					let [attrName, attrVal] = attribute.split("=");
					parent.children[parent.children.length - 1].attributes[attrName] =
						attrVal.slice(1, -1);
				}
			}
		}
	}

	/** Converts the SVG's elements to Bezier splines */
	/** NOTE: in SVG, the point (0,0) is the top-left corner */
	toBeziers() {
		let splines = [];
		if (this.dom.children[0].tag !== "svg")
			throw new Error("XML string is not an SVG");
		for (let element of this.dom.children[0].children ?? []) {
			switch (element.tag) {
				case "rect":
					// SVG rectangle to BezierSpline
					if (element.attributes.rx || element.attributes.ry)
						throw new Error("SVG rounded rectangles are not yet supported");

					const x = parseFloat(element.attributes.x),
						y = parseFloat(element.attributes.y),
						width = parseFloat(element.attributes.width),
						height = parseFloat(element.attributes.height),
						p1 = [x, y],
						p2 = [x + width, y],
						p3 = [x + width, y + height],
						p4 = [x, y + height];
					splines.push(
						new BezierSpline([
							new BezierCurve([p1, p1, p2, p2]),
							new BezierCurve([p2, p2, p3, p3]),
							new BezierCurve([p3, p3, p4, p4]),
							new BezierCurve([p4, p4, p1, p1]),
						])
					);
					break;
				case "circle":
					// SVG circle to BezierSpline
					// NOTE: This is an approximation using 4 cubic Bezier curves
					// Based on https://spencermortensen.com/articles/bezier-circle/
					const cx = parseFloat(element.attributes.cx),
						cy = parseFloat(element.attributes.cy),
						r = parseFloat(element.attributes.r),
						a = 1.00005507808 * r,
						b = 0.55342925736 * r,
						c = 0.99873327689 * r;
					splines.push(
						new BezierSpline([
							new BezierCurve([
								[cx, cy + a],
								[cx + b, cy + c],
								[cx + c, cy + b],
								[cx + a, cy],
							]),
							new BezierCurve([
								[cx + a, cy],
								[cx + c, cy - b],
								[cx + b, cy - c],
								[cx, cy - a],
							]),
							new BezierCurve([
								[cx, cy - a],
								[cx - b, cy - c],
								[cx - c, cy - b],
								[cx - a, cy],
							]),
							new BezierCurve([
								[cx - a, cy],
								[cx - c, cy + b],
								[cx - b, cy + c],
								[cx, cy + a],
							]),
						])
					);
					break;
				case "line":
					// SVG line to BezierSpline
					const x1 = parseFloat(element.attributes.x1),
						y1 = parseFloat(element.attributes.y1),
						x2 = parseFloat(element.attributes.x2),
						y2 = parseFloat(element.attributes.y2);
					splines.push(
						new BezierSpline([
							new BezierCurve([
								[x1, y1],
								[x1, y1],
								[x2, y2],
								[x2, y2],
							]),
						])
					);
					break;
				case "polyline":
					// SVG polyline to BezierSpline
					const shapePoints = element.attributes.points
						.trim()
						.split(/\s+/)
						.map((point) => point.split(",").map(parseFloat));
					let shapeCurves = [];
					for (let i = 0; i < shapePoints.length - 1; i++) {
						shapeCurves.push(
							new BezierCurve([
								shapePoints[i],
								shapePoints[i],
								shapePoints[i + 1],
								shapePoints[i + 1],
							])
						);
					}
					splines.push(new BezierSpline(shapeCurves));
					break;
				case "polygon":
					// SVG polygon to BezierSpline
					const points = element.attributes.points
						.trim()
						.split(/\s+/)
						.map((point) => point.split(",").map(parseFloat));
					let curves = [];
					for (let i = 0; i < points.length; i++) {
						curves.push(
							new BezierCurve([
								points[i],
								points[i],
								points[(i + 1) % points.length],
								points[(i + 1) % points.length],
							])
						);
					}
					splines.push(new BezierSpline(curves));
					break;
				case "path":
					// SVG path to BezierSpline
					let tokens = element.attributes.d.trim().split(/\s+/);
					splines.push(new BezierSpline(pathToBeziers(tokens)));
					break;
				default:
					throw new Error(`SVG element <${element.tag}> is not supported`);
			}
		}
		return splines;
	}

	/** Creates an SVG object from a list of BezierSplines */
	static from(splines) {
		let output = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">`;
		for (let spline of splines) {
			output +=
				`<path stroke="black" fill="none" stroke-width="2" ` +
				`d="M ${spline.beziers[0].controls[0].join(" ")} `;
			for (let curve of spline.beziers) {
				output += `C ${curve.controls
					.slice(1)
					.map((point) => point.join(" "))
					.join(" ")} `;
			}
			output = output.slice(0, -1);
			output += `"/>`;
		}
		output += "</svg>";
		return new SVG(output);
	}
}

/** Converts a tokenized version of the d attribute to an array of BezierSplines */
function pathToBeziers(tokens) {
	let pathCurves = [],
		currentPos = [0, 0],
		startPos = [0, 0];
	for (let i = 0; i < tokens.length /* incremented in loop */; ) {
		let command = tokens[i];
		switch (command) {
			case "M":
				currentPos = [parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])];
				i += 3;
				break;
			case "m":
				currentPos[0] += parseFloat(tokens[i + 1]);
				currentPos[1] += parseFloat(tokens[i + 2]);
				i += 3;
				break;
			case "C":
				pathCurves.push(
					new BezierCurve([
						currentPos,
						[parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])],
						[parseFloat(tokens[i + 3]), parseFloat(tokens[i + 4])],
						[parseFloat(tokens[i + 5]), parseFloat(tokens[i + 6])],
					])
				);
				currentPos = [parseFloat(tokens[i + 5]), parseFloat(tokens[i + 6])];
				i += 7;
				break;
			case "c":
				let args = tokens
					.slice(i + 1, i + 7)
					.map((token, i) => parseFloat(token) + currentPos[i % 2]);
				pathCurves.push(
					new BezierCurve([
						currentPos,
						[args[0], args[1]],
						[args[2], args[3]],
						[args[4], args[5]],
					])
				);
				currentPos = [args[4], args[5]];
				i += 7;
				break;
			case "s":
				for (let j = 1; j <= 4; j++)
					tokens[i + j] = (
						parseFloat(tokens[i + j]) + currentPos[(j + 1) % 2]
					).toString();
			case "S":
				// Smooth cubic Bezier to cubic Bezier conversion
				// Based on https://www.w3.org/TR/SVG/paths.html#PathDataCubicBezierCommands
				let lastCurve = pathCurves[pathCurves.length - 1],
					lastControl = lastCurve.controls[2],
					reflectedControl = [
						2 * currentPos[0] - lastControl[0],
						2 * currentPos[1] - lastControl[1],
					];
				pathCurves.push(
					new BezierCurve([
						currentPos,
						reflectedControl,
						[parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])],
						[parseFloat(tokens[i + 3]), parseFloat(tokens[i + 4])],
					])
				);
				currentPos = [parseFloat(tokens[i + 3]), parseFloat(tokens[i + 4])];
				i += 5;
				break;
			case "l":
				tokens[i + 1] = (parseFloat(tokens[i + 1]) + currentPos[0]).toString();
				tokens[i + 2] = (parseFloat(tokens[i + 2]) + currentPos[1]).toString();
			case "L":
				pathCurves.push(
					new BezierCurve([
						currentPos,
						currentPos,
						[parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])],
						[parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])],
					])
				);
				currentPos = [parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])];
				i += 3;
				break;
			case "Q":
				// Quadratic Bezier to Cubic Bezier conversion
				// Based on https://fontforge.org/docs/techref/bezier.html#converting-truetype-to-postscript
				pathCurves.push(
					new BezierCurve([
						currentPos,
						[
							currentPos[0] / 3 + (2 * parseFloat(tokens[i + 1])) / 3,
							currentPos[1] / 3 + (2 * parseFloat(tokens[i + 2])) / 3,
						],
						[
							parseFloat(tokens[i + 1]) / 3 +
								(2 * parseFloat(tokens[i + 3])) / 3,
							parseFloat(tokens[i + 2]) / 3 +
								(2 * parseFloat(tokens[i + 4])) / 3,
						],
						[parseFloat(tokens[i + 3]), parseFloat(tokens[i + 4])],
					])
				);
				currentPos = [parseFloat(tokens[i + 3]), parseFloat(tokens[i + 4])];
				i += 5;
				break;
			case "q":
				let qArgs = tokens
					.slice(i + 1, i + 5)
					.map((token, i) => parseFloat(token) + currentPos[i % 2]);
				pathCurves.push(
					new BezierCurve([
						currentPos,
						[
							currentPos[0] / 3 + (2 * qArgs[0]) / 3,
							currentPos[1] / 3 + (2 * qArgs[1]) / 3,
						],
						[
							qArgs[0] / 3 + (2 * qArgs[2]) / 3,
							qArgs[1] / 3 + (2 * qArgs[3]) / 3,
						],
						[qArgs[2], qArgs[3]],
					])
				);
				currentPos = [qArgs[2], qArgs[3]];
				i += 5;
				break;
			case "h":
				tokens[i + 1] = (parseFloat(tokens[i + 1]) + currentPos[0]).toString();
			case "H":
				pathCurves.push(
					new BezierCurve([
						currentPos,
						currentPos,
						[currentPos[0] + parseFloat(tokens[i + 1]), currentPos[1]],
						[currentPos[0] + parseFloat(tokens[i + 1]), currentPos[1]],
					])
				);
				currentPos = [currentPos[0] + parseFloat(tokens[i + 1]), currentPos[1]];
				i += 2;
				break;
			case "v":
				tokens[i + 2] = (parseFloat(tokens[i + 2]) + currentPos[1]).toString();
			case "V":
				pathCurves.push(
					new BezierCurve([
						currentPos,
						currentPos,
						[currentPos[0], currentPos[1] + parseFloat(tokens[i + 2])],
						[currentPos[0], currentPos[1] + parseFloat(tokens[i + 2])],
					])
				);
				currentPos = [currentPos[0], currentPos[1] + parseFloat(tokens[i + 2])];
				i += 2;
				break;
			case "Z":
			case "z":
				pathCurves.push(
					new BezierCurve([currentPos, currentPos, startPos, startPos])
				);
				break;
			default:
				throw new Error(`Invalid or unsupported SVG path command: ${command}`);
		}
		if (i === 0) startPos = currentPos;
	}
	return pathCurves;
}

export { SVG };

/*console.log(
	SVG.from(
		new SVG(`<svg xmlns="http://www.w3.org/2000/svg">
		<rect x="10" y="10" width="100" height="50"/>
		<circle cx="150" cy="75" r="50"/>
		<line x1="200" y1="10" x2="300" y2="60"/>
		<polyline points="350,10 400,50 450,10"/>
		<polygon points="500,10 550,50 600,10"/>
		<path d="M 10 100 C 20 150, 40 150, 50 100 S 80 50, 90 100"/>
	</svg>`).toBeziers()
	).toString()
);*/
