class Transformation {
  constructor(matrix) {
    this.matrix = matrix
  }

  apply(vector) {
    vector = [...vector, 1]
    let newVector = []
    for (let row of this.matrix) {
      newVector.push(dot(vector, row))
    }
    return newVector
  }

  then(other) {
    const newMatrix = matrixMultiply(other.matrix, this.matrix)
    return new Transformation(newMatrix)
  }
}

class Translation extends Transformation {
  constructor(translation_vector) {
    translation_vector = [...translation_vector, 1]
    const length = translation_vector.length
    let matrix = []
    for (let i = 0; i < length; i++) {
      let row = []
      for (let j = 0; j < length - 1; j++) {
        let value = 0
        if (i == j) value = 1
        row.push(value)
      }
      row.push(translation_vector[i])
      matrix.push(row)
    }
    super(matrix)
  }
}

class Reflection extends Transformation {
  constructor(normalVector, initialPoint = 0) {
    let matrix
    if (initialPoint === 0) {
      normalVector = [...normalVector]
      const normalLength = normalVector.length
      const magnitudeSquared = dot(normalVector, normalVector)
      matrix = []
      for (let i = 0; i < normalLength; i++) {
        let row = []
        for (let j = 0; j < normalLength; j++) {
          let value = 0
          if (i == j) value++
          value -= 2 * (normalVector[i] * normalVector[j]) / magnitudeSquared
          row.push(value)
        }
        row.push(0)
        matrix.push(row)
      }
      let row = Array(normalLength).fill(0)
      row.push(1)
      matrix.push(row)
    }
    else {
      matrix = (new Translation(negative(initialPoint))).then(new Reflection(normalVector)).then(new Translation(initialPoint)).matrix
    }
    super(matrix)
  }
}

class Glide2d extends Transformation {
  constructor(displacement, normalVector, initialPoint = 0) {
    normalVector = normalize([...normalVector])
    const displacementVector = [-displacement * normalVector[1], displacement * normalVector[0]]
    let matrix = (new Reflection(normalVector, initialPoint)).then(new Translation(displacementVector)).matrix
    super(matrix)
  }
}

class Rotation2d extends Transformation {
  constructor(angle, center = 0) {
    let matrix
    if (center === 0) {
      matrix = [
        [Math.cos(angle), -Math.sin(angle), 0],
        [Math.sin(angle), Math.cos(angle), 0],
        [0,0,1]
      ]
    }
    else {
      matrix = (new Translation(negative(center))).then(new Rotation2d(angle)).then(new Translation(center)).matrix
    }
    super(matrix)
  }
}


function normalize(vector) {
  const length = Math.sqrt(dot(vector, vector))
  return vector.map(coordinate =>
    coordinate / length)
}

function negative(vector) {
  return vector.map(coordinate =>
    -coordinate
  )
}

function dot(vectorA, vectorB) {
  let dot_product = 0
  const size = vectorA.length
  for (let i = 0; i < size; i++) {
    dot_product += vectorA[i] * vectorB[i]
  }
  return dot_product
}

function matrixMultiply(MatrixA, MatrixB) {
  const size = MatrixA.length
  let newMatrix = []
  for (let i = 0; i < size; i++) {
    let newRow = []
    let rowA = MatrixA[i]
    for (let j = 0; j < size; j++) {
      let colB = MatrixB.map(row => row[j])
      newRow.push(dot(rowA, colB))
    }
    newMatrix.push(newRow)
  }
  return newMatrix
}

export { Transformation, Translation, Reflection, Glide2d, Rotation2d }