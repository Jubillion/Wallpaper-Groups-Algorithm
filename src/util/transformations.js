import { Vector, Matrix } from "./linear_algebra.js";

/** Base class for geometric transformations represented by matrices */
class Transformation {
	constructor(matrix) {
		this.matrix = matrix;
	}

	matrix = Matrix.identity(3);

	apply(vector) {
		let vector2 = vector.clone();
		vector2.components.push(1);
		vector2 = this.matrix.times(vector2);
		vector2 = new Vector(vector2.components.slice(0, -1));
		return vector2;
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
		let translationVector2 = translationVector.clone();
		translationVector2.components.push(1);
		let matrix = Matrix.identity(length);
		matrix.rows.push(Array(length).fill(0));
		matrix.columns.push(translationVector2.components);

		super(matrix);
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
	}
}

/** A reflection represented by a normal vector and an optional initial point */
class Reflection extends Transformation {
	constructor(normal, initialPoint = null) {
		let matrix;
		if (initialPoint === null) {
			let normal2 = normal.clone();
			matrix = Matrix.identity(normal2.dimension);
			let vectors = [];
			for (let i = 0; i < normal2.dimension; i++)
				vectors.push(normal2.scale(normal2.components[i]));
			matrix = matrix.plus(
				Matrix.from(vectors).scale(-2 / normal2.magnitude ** 2)
			);
			matrix.rows.push(Array(normal2.dimension).fill(0));
			matrix.columns.push(Array(normal2.dimension).fill(0).concat([1]));
		} else {
			matrix = new Translation(initialPoint.scale(-1))
				.then(new Reflection(normal))
				.then(new Translation(initialPoint)).matrix;
		}

		super(matrix);
	}
}

/** A glide reflection in 2D represented by a displacement, a normal vector, and an optional initial point */
class Glide2d extends Transformation {
	constructor(displacement, normal, initialPoint = null) {
		let normal2 = normal.normalize();
		const ROT90 = new Rotation2d(Math.PI / 2);
		const displacementVector = ROT90.apply(normal2).scale(displacement);
		let matrix = new Reflection(normal2, initialPoint).then(
			new Translation(displacementVector)
		).matrix;

		super(matrix);
	}
}

export { Transformation, Translation, Reflection, Glide2d, Rotation2d };
