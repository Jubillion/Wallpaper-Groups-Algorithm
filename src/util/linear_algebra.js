/** A vector of any size */
class Vector {
	constructor(components) {
		this._components = components;
	}
	_components = [0];
	magnitudeCache = null;

	// For conversions to String and Number
	toString() {
		return `〈${this._components.join(", ")}〉`;
	}
	valueOf() {
		return this.magnitude;
	}

	set components(newComponents) {
		this._components = newComponents;
		this.magnitudeCache = null;
	}
	get components() {
		let components = [...this._components],
			self = this;
		components.push = function (component) {
			self._components.push(component);
			self.magnitudeCache = null;
		};
		return components;
	}

	get dimension() {
		return this._components.length;
	}

	/** Returns the dot product of this vector with another vector */
	dot(other) {
		if (this._components.length !== other._components.length)
			throw new Error("Vectors must have the same number of components");
		let result = 0;
		for (let i = 0; i < this._components.length; i++)
			result += this._components[i] * other._components[i];
		return result;
	}

	/** Returns the sum of this vector and another vector */
	plus(other) {
		if (this._components.length !== other._components.length)
			throw new Error("Vectors must have the same number of components");
		let result = [];
		for (let i = 0; i < this._components.length; i++)
			result.push(this._components[i] + other._components[i]);
		return new Vector(result);
	}

	get magnitude() {
		if (this.magnitudeCache !== null) return this.magnitudeCache;
		this.magnitudeCache = Math.sqrt(this.dot(this));
		return this.magnitudeCache;
	}

	/** Returns a new vector that is this vector scaled by a factor */
	scale(factor) {
		let newComponents = this._components.map(
			(component) => component * factor
		);
		return new Vector(newComponents);
	}

	/** Returns a new vector that is the normalized version of this vector */
	normalize() {
		return this.scale(1 / this.magnitude);
	}

	/** Returns a copy of this vector */
	clone() {
		return new Vector(this._components.flat());
	}
}

/** A matrix of any size */
class Matrix {
	constructor(rows) {
		this.rows = rows;
	}

	rows = [[0]];
	columnsCache = null;

	// For String conversions
	toString() {
		return this.rows
			.map(
				(row, i) =>
					(i === 0 ? "┌" : i === this.rows.length - 1 ? "└" : "│") +
					row.join(" ") +
					(i === 0 ? "┐" : i === this.rows.length - 1 ? "┘" : "│")
			)
			.join("\n");
	}

	set rows(newRows) {
		this.rows = newRows;
		this.columnsCache = null;
	}

	get rows() {
		return this.rows;
	}

	get columns() {
		if (this.columnsCache) return this.columnsCache;

		let columns = [];
		for (let i = 0; i < this.rows[0].length; i++) {
			let column = [];
			for (let j = 0; j < this.rows.length; j++) {
				column.push(this.rows[j][i]);
			}
			columns.push(column);
		}

		let self = this;

		// I know it's "bad practice" to modify a buit-in prototype
		// but this is a convenient way to edit the matrix
		columns.push = function (column) {
			for (let i = 0; i < self.rows.length; i++) {
				self.rows[i].push(column[i]);
			}
			self.columnsCache = null;
		};
		this.columnsCache = columns;
		return columns;
	}

	set columns(newColumns) {
		for (let i = 0; i < newColumns.length; i++) {
			for (let j = 0; j < newColumns[i].length; j++) {
				this.rows[j][i] = newColumns[i][j];
			}
		}
		this.columnsCache = newColumns;
		let self = this;
		this.columnsCache.push = function (column) {
			for (let i = 0; i < this.length; i++) {
				self.rows[i].push(column[i]);
			}
			self.columnsCache = null;
		};
	}

	/** Creates a matrix from an array of column vectors */
	static from(vectors) {
		let rows = [];
		for (let vector of vectors) {
			for (let i = 0; i < vector.components.length; i++) {
				if (!rows[i]) rows[i] = [];
				rows[i].push(vector.components[i]);
			}
		}
		return new Matrix(rows);
	}

	/** Multiplies this matrix by a vector on its right */
	timesVector(vector) {
		if (!(vector instanceof Vector)) {
			throw new Error("Argument must be a Vector");
		}
		if (this.columns.length !== vector.dimension) {
			throw new Error("Matrix columns must match vector components");
		}
		let result = [];
		for (let row of this.rows) {
			result.push(new Vector(row).dot(vector));
		}
		return new Vector(result);
	}

	/** Multiplies this matrix by another matrix on its right */
	timesMatrix(other) {
		if (!(other instanceof Matrix)) {
			throw new Error("Argument must be a Matrix");
		}
		if (this.columns.length !== other.rows.length) {
			throw new Error("Matrix columns must match other matrix rows");
		}
		let resultVectors = [];
		for (let column of other.columns) {
			resultVectors.push(this.timesVector(new Vector(column)));
		}
		return Matrix.from(resultVectors);
	}

	/** Multiplies this matrix by a vector or another matrix on its right */
	times(other) {
		if (other instanceof Vector) {
			return this.timesVector(other);
		}
		if (other instanceof Matrix) {
			return this.timesMatrix(other);
		}
		throw new Error("Argument must be a Vector or Matrix");
	}

	/** Returns a new matrix that is this matrix scaled by a factor */
	scale(factor) {
		let newRows = this.rows.map((row) =>
			row.map((value) => value * factor)
		);
		return new Matrix(newRows);
	}

	/** Returns a new matrix that is the sum of this matrix and another matrix */
	plus(other) {
		if (!(other instanceof Matrix))
			throw new Error("Argument must be a Matrix");
		if (
			this.rows.length !== other.rows.length ||
			this.columns.length !== other.columns.length
		)
			throw new Error("Matrices must have the same dimensions");
		let newVectors = [];
		for (let i = 0; i < this.columns.length; i++)
			newVectors.push(
				new Vector(this.columns[i]).plus(new Vector(other.columns[i]))
			);
		return Matrix.from(newVectors);
	}

	/** Returns this matrix's inverse if it's a 2x2 matrix */
	invert2x2() {
		if (this.rows.length !== 2 || this.columns.length !== 2) {
			throw new Error("Matrix must be 2x2 to invert");
		}
		const [[a, b], [c, d]] = this.rows;
		const det = a * d - b * c;
		if (det === 0) {
			throw new Error("Matrix is singular and cannot be inverted");
		}
		const invDet = 1 / det;
		return new Matrix([
			[d, -b],
			[-c, a],
		]).scale(invDet);
	}

	/** Creates an identity matrix of given size */
	static identity(size) {
		let rows = [];
		for (let i = 0; i < size; i++) {
			let row = [];
			for (let j = 0; j < size; j++) {
				row.push(i === j ? 1 : 0);
			}
			rows.push(row);
		}
		return new Matrix(rows);
	}
}

/** A 2D lattice defined by two basis vectors */
class Lattice2 {
	constructor(v1, v2) {
		this.v1 = v1;
		this.v2 = v2;
	}

	v1 = new Vector([1, 0]);
	v2 = new Vector([0, 1]);

	// For String conversions
	toString() {
		return `Lattice2
	${this.v1}
	${this.v2}`;
	}

	/** Gets the coordinates of a vector in the lattice basis */
	coords(vector) {
		let matrix = Matrix.from([this.v1, this.v2]).invert2x2();
		return matrix.times(vector);
	}

	/** Gets a vector with the coordinates in the lattice basis */
	vector(coords) {
		let matrix = Matrix.from([this.v1, this.v2]);
		return matrix.times(coords);
	}

	/** Checks if a vector is included in the lattice */
	includes(vector, tol = 1e-6) {
		let coords = this.coords(vector);
		let xError = Math.abs(
				coords.components[0] - Math.round(coords.components[0])
			),
			yError = Math.abs(
				coords.components[1] - Math.round(coords.components[1])
			);
		return xError < tol && yError < tol;
	}

	/** Returns the angle between the two basis vectors */
	angle() {
		return Math.acos(
			this.v1.dot(this.v2) / (this.v1.magnitude * this.v2.magnitude)
		);
	}

	/** Returns the type of lattice, determined by its unit cell */
	getType(tol = 1e-6) {
		const a = this.v1.magnitude,
			b = this.v2.magnitude,
			angle = this.angle();
		if (Math.abs(a - b) < tol) {
			if (Math.abs(angle - Math.PI / 2) < tol) return "square";
			if (
				Math.abs(angle - Math.PI / 3) < tol ||
				Math.abs(angle - (2 * Math.PI) / 3) < tol
			)
				return "hexagonal";
			return "rhombic";
		}
		if (Math.abs(angle - Math.PI / 2) < tol) return "rectangular";
		return "oblique";
	}

	/** Reduces the lattice to its shortest two basis vectors */
	reduce() {
		let u = this.v1,
			v = this.v2;
		if (v.magnitude > u.magnitude) {
			[u, v] = [v, u];
		}
		while (v.magnitude < u.magnitude) {
			let q = Math.round(u.dot(v.scale(1 / v.magnitude ** 2)));
			let r = u.plus(v.scale(-q));
			u = v;
			v = r;
		}
		return new Lattice2(u, v);
	}
}

export { Vector, Matrix, Lattice2 };
