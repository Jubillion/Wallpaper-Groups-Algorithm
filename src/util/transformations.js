import { Vector, Matrix } from "./linear_algebra";

/** Base class for geometric transformations represented by matrices */
class Transformation {
	constructor(matrix) {
		this.matrix = matrix;
	}

	apply(vector) {
		vector = vector.clone();
		vector.components.push(1);
		vector = this.matrix.times(vector);
		vector = new Vector(vector.components.slice(0, -1));
		return vector;
	}

	then(other) {
		const newMatrix = other.matrix.times(this.matrix);
		return new Transformation(newMatrix);
	}
}

/** A translation represented by a vector */
class Translation extends Transformation {
	constructor(translationVector) {
		const length = translationVector.dimension;
		translationVector = translationVector.clone();
		translationVector.components.push(1);
		let matrix = Matrix.identity(length);
		matrix.rows.push(Array(length).fill(0));
		matrix.columns.push(translationVector.components);
		
		super(matrix);
		super.matrix = matrix;
	}
}

/** A reflection represented by a normal vector and an optional initial point */
class Reflection extends Transformation {
	constructor(normal, initialPoint = null) {
		let matrix;
		if (initialPoint === null) {
			normal = normal.clone();
			matrix = Matrix.identity(normal.dimension);
			let vectors = [];
			for (let i = 0; i < normal.dimension; i++)
				vectors.push(normal.scale(normal.components[i]));
			matrix = matrix.plus(Matrix.from(vectors).scale(-2 / normal.dot(normal)));
			matrix.rows.push(Array(normal.dimension).fill(0));
			matrix.columns.push(Array(normal.dimension).fill(0).concat([1]));
		} else {
			matrix = new Translation(initialPoint.scale(-1))
				.then(new Reflection(normal))
				.then(new Translation(initialPoint)).matrix;
		}

		super(matrix);
		super.matrix = matrix;
	}
}

/** A glide reflection in 2D represented by a displacement, a normal vector, and an optional initial point */
class Glide2d extends Transformation {
	constructor(displacement, normal, initialPoint = 0) {
		normal = normal.normalize();
		const rot90 = new Matrix([
			[0, -1],
			[1, 0],
		]);
		const displacementVector = rot90.times(normal).scale(displacement);
		let matrix = new Reflection(normal, initialPoint).then(
			new Translation(displacementVector)
		).matrix;

		super(matrix);
		super.matrix = matrix;
	}
}

/** A rotation in 2D represented by an angle and an optional center point */
class Rotation2d extends Transformation {
	constructor(angle, center = null) {
		let matrix;
		if (center === null) {
			matrix = new Matrix([
				[Math.cos(angle), -Math.sin(angle), 0],
				[Math.sin(angle), Math.cos(angle), 0],
				[0, 0, 1],
			]);
		} else {
			matrix = new Translation(center.scale(-1))
				.then(new Rotation2d(angle))
				.then(new Translation(center)).matrix;
		}

		super(matrix);
		super.matrix = matrix;
	}
}

export { Transformation, Translation, Reflection, Glide2d, Rotation2d };
