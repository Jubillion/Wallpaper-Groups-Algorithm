class Rational {
	/** new Rational(numerator, denominator) */
	constructor(numerator, denominator) {
		if (denominator === 0) throw new RangeError("Denominator cannot be zero");
		if (denominator < 0) {
			numerator = -numerator;
			denominator = -denominator;
		}
		const d = gcd(numerator, denominator);
		this.numerator = numerator / d;
		this.denominator = denominator / d;
	}

	numerator = 0;
	denominator = 1;

	// For when it gets converted to a String or Number
	toString() {
		if (this.denominator === 1 || this.numerator === 0)
			return `${this.numerator}`;
		return `${this.numerator}/${this.denominator}`;
	}
	valueOf() {
		return this.numerator / this.denominator;
	}

	// Basic operations
	plus(other) {
		const numerator =
			this.numerator * other.denominator + other.numerator * this.denominator;
		const denominator = this.denominator * other.denominator;
		return new Rational(numerator, denominator);
	}
	minus(other) {
		const numerator =
			this.numerator * other.denominator - other.numerator * this.denominator;
		const denominator = this.denominator * other.denominator;
		return new Rational(numerator, denominator);
	}
	times(other) {
		const numerator = this.numerator * other.numerator;
		const denominator = this.denominator * other.denominator;
		return new Rational(numerator, denominator);
	}
	/** Divides by another Rational */
	over(other) {
		if (other.numerator === 0) throw new RangeError("Cannot divide by zero");
		const numerator = this.numerator * other.denominator;
		const denominator = this.denominator * other.numerator;
		return new Rational(numerator, denominator);
	}
	equals(other) {
		return (
			this.numerator === other.numerator &&
			this.denominator === other.denominator
		);
	}
}

/** Irrational in the form a + b√c */
class Irrational {
	/** new Irrational(a, b, c, ...extras)
	 *      ...extras are Objects in the form {b: Rational, c: Rational}
	 */
	constructor(a, b, c, ...extras) {
		// TODO: factor out perfect squares from c and simplify a and b accordingly
		// TODO: use that for extras as well, combining like terms where possible
		if ([{ b, c }].concat(extras).some(({ c }) => c < 0))
			throw new RangeError("c cannot be negative");
		this.a = a instanceof Rational ? a : new Rational(a, 1);
		this.b = b instanceof Rational ? b : new Rational(b, 1);
		this.c = c instanceof Rational ? c : new Rational(c, 1);
		this.extras = extras;
	}

	a = new Rational(0, 1);
	b = new Rational(0, 1);
	c = new Rational(0, 1);
	extras = [];

	// For when it gets converted to a String or Number
	toString() {
		if (this.b.numerator === 0) return this.a.toString();
		if (this.a.numerator === 0) return `${this.b}√${this.c}`;
		return `${this.a} + ${this.b}√${this.c}`;
	}
	valueOf() {
		let total =
			this.a.valueOf() + this.b.valueOf() * Math.sqrt(this.c.valueOf());
		for (const { b, c } of this.extras) {
			total += b.valueOf() * Math.sqrt(c.valueOf());
		}
		return total;
	}

	/** Static method to create an Irrational from a Rational, with b = 0 and c = 1 */
	static from(rational) {
		if (!(rational instanceof Rational))
			throw new TypeError("Argument must be a Rational");
		return new Irrational(rational, new Rational(0, 1), new Rational(1, 1));
	}

	// Basic operations
	plus(other) {
		const a = this.a.plus(other.a);
		if (this.c.equals(other.c)) {
			const b = this.b.plus(other.b);
			return new Irrational(a, b, this.c);
		}
		return new Irrational(a, this.b, this.c, { b: other.b, c: other.c });
	}
	minus(other) {
		const a = this.a.minus(other.a);
		if (this.c.equals(other.c)) {
			const b = this.b.minus(other.b);
			return new Irrational(a, b, this.c);
		}
		return new Irrational(a, this.b, this.c, {
			b: other.b.times(new Rational(-1, 1)),
			c: other.c,
		});
	}
	times(other) {
		// Distribute the multiplication over addition, with all the extras too
		// NOTE: AI generated cuz I'm too lazy to write it, not tested
		let result = new Irrational(
			this.a.times(other.a),
			this.a.times(other.b).plus(this.b.times(other.a)),
			this.c.times(other.c)
		);
		for (const { b, c } of this.extras) {
			result = result.plus(
				new Irrational(
					new Rational(0, 1),
					this.a.times(b).plus(this.b.times(new Rational(0, 1))),
					this.c.times(c)
				)
			);
		}
		for (const { b, c } of other.extras) {
			result = result.plus(
				new Irrational(
					new Rational(0, 1),
					this.a.times(b).plus(this.b.times(new Rational(0, 1))),
					this.c.times(c)
				)
			);
		}
		return result;
	}
	over(other) {
		if (other.a.numerator === 0 && other.b.numerator === 0)
			throw new RangeError("Cannot divide by zero");
		// Multiply numerator and denominator by the conjugate of the denominator to rationalize it
		const conjugate = new Irrational(
			other.a,
			other.b.times(new Rational(-1, 1)),
			other.c
		);
		const denominator = other.times(conjugate);
		return this.a
			.times(d)
			.over(denominator)
			.minus(
				new Irrational(0, this.a.times(other.b).over(denominator), other.c)
			)
			.plus(new Irrational(0, this.b.times(other.a).over(denominator), this.c))
			.minus(
				new Irrational(
					0,
					this.b.times(other.b).over(denominator),
					this.c.times(other.c)
				)
			);
	}
	equals(other) {
		if (!this.a.equals(other.a)) return false;
		if (!this.b.equals(other.b)) return false;
		if (!this.c.equals(other.c)) return false;
		if (this.extras.length !== other.extras.length) return false;
		const e1 = this.extras.sort((e1, e2) => e1.c.valueOf() - e2.c.valueOf());
		const e2 = other.extras.sort((e1, e2) => e1.c.valueOf() - e2.c.valueOf());
		for (let i = 0; i < e1.length; i++) {
			if (!e1[i].b.equals(e2[i].b)) return false;
			if (!e1[i].c.equals(e2[i].c)) return false;
		}
		return true;
	}
}

/** Euclidean algorithm */
function gcd(a, b) {
	a = Math.abs(Math.round(a));
	b = Math.abs(Math.round(b));
	if (a === 0) return b;
	if (b === 0) return a;
	while (b !== 0) {
		const t = a % b;
		a = b;
		b = t;
	}
	return a;
}

export { Rational, Irrational };
