# Testing Order Files

## `groups.json`

This file is the input and describes the symmetries of all of the groups. The symmetries are as follows:

> **Note**: Some of the symmetries and groups in this file may be uneccessary, but they are included nonetheless for the sake of completeness.

* `r2`: Reflection 2; a reflection of order 2 anywhere on the wallpaper.
* `r3`: Reflection 3; a reflection of order 3 anywhere on the wallpaper.
* `r4`: Reflection 4; a reflection of order 4 anywhere on the wallpaper. This cannot exist without `r2`.
* `r6`: Reflection 6; a reflection of order 6 anywhere on the wallpaper. This cannot exist without `r2` and `r3`.
* `m1`: Mirror 1; a singular mirror parallel to either of the basis vectors of the lattice.
* `m2`: Mirror 2; a second mirror parallel to the other basis vector. Cannot exist without `m1`.
* `m1c`: Mirror 1 (across the) Center; one mirror from either (0,0) to (1,1) or from (1,0) to (0,1).
* `m2c`: Mirror 2 (across the) Center; a second mirror from either (0,0) to (1,1) or from (1,0) to (0,1). Cannot exist without `m1c`.
* `m1s`: Mirror 1 Star-shaped; a set of mirrors that, along with `m1c`, create two six-sided stars. Unique to `p3m1` and `p6m`.
* `g1`: Glide 1; a singular glide parallel to either of the basis vectors of the lattice.
* `g2`: Glide 1; a second glide parallel to either of the basis vectors of the lattice. Cannot exist without `g1`.
* `g1c`: Glide 1 (across the) Center; a singular glide parallel to either `m1c` or `m2c` above.
* `g2c`: Glide 2 (across the) Center; a second glide parallel to either `m1c` or `m2c` above. Cannot exist without `g1c`.
* `g1s`: Glide 1 Star-shaped; a set of glides parallel to the mirrors in `m1s`. Unique to `p6m`.

## `create_tree.js`

This file takes the input from `groups.json` and find the best order to test for the symmetries, which it does by creating a binary tree and trying to make it as symmetrical as possible. It outputs this order to `tree.json`.

## `tree.json`

This file is the output to be used with our algorithm. It is structured as a binary tree.
