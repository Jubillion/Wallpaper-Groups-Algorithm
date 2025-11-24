class Vector {
	constructor(components) {
        this.components = components;
		this.dimension = this.components.length;
	}

	dimension = 0;
	components = [0];
	magnitudeCache = null;

	toString() {
		return `〈${this.components.join(", ")}〉`;
	}
	valueOf() {
		return this.magnitude;
	}

	set components(newComponents) {
		this.components = newComponents;
		this.magnitudeCache = null;
		this.dimension = newComponents.length;
	}
	get components() {
		components = [...this.components];
		let self = this;
		components.push = function (component) {
			self.components.push(component);
			self.magnitudeCache = null;
			self.dimension = self.components.length;
		};
		return components;
	}

	dot(other) {
		if (this.components.length !== other.components.length)
			throw new Error("Vectors must have the same number of components");
		let result = 0;
		for (let i = 0; i < this.components.length; i++)
			result += this.components[i] * other.components[i];
		return result;
	}

	plus(other) {
		if (this.components.length !== other.components.length)
			throw new Error("Vectors must have the same number of components");
		let result = [];
		for (let i = 0; i < this.components.length; i++)
			result.push(this.components[i] + other.components[i]);
		return new Vector(result);
	}

	get magnitude() {
		if (this.magnitudeCache !== null) return this.magnitudeCache;
		this.magnitudeCache = Math.sqrt(this.dot(this));
		return this.magnitudeCache;
	}

	scale(factor) {
		let newComponents = this.components.map((component) => component * factor);
		return new Vector(newComponents);
	}

	normalize() {
		return this.scale(1 / this.magnitude);
	}

	clone() {
		return new Vector([...this.components]);
	}
}

class Matrix {
	constructor(rows) {
		this.rows = rows;
	}

	rows = [[0]];
	columnsCache = null;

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

	timesVector(vector) {
		if (!(vector instanceof Vector)) {
			throw new Error("Argument must be a Vector");
		}
		if (this.columns[0].length !== vector.components.length) {
			throw new Error("Matrix columns must match vector components");
		}
		let result = [];
		for (let row of this.rows) {
			result.push(new Vector(row).dot(vector));
		}
		return new Vector(result);
	}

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

	times(other) {
		if (other instanceof Vector) {
			return this.timesVector(other);
		}
		if (other instanceof Matrix) {
			return this.timesMatrix(other);
		}
		throw new Error("Argument must be a Vector or Matrix");
	}

	scale(factor) {
		let newRows = this.rows.map((row) => row.map((value) => value * factor));
		return new Matrix(newRows);
	}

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

class Lattice {}

export { Vector, Matrix, Lattice };
