# 3D models

`right-ankle.glb` is adapted from BodyParts3D, (c) The Database Center for Life
Science, licensed under CC Attribution-Share Alike 2.1 Japan
(https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en).

Changes: cropped to the right lower leg and foot, simplified, and re-centered by
`scripts/build-ankle-model.py`. The adapted model carries the same license. The
credit line in the app has to stay wherever the model is shown.

The deltoid ligament is not in the dataset. It is our own drawing.

`belly.glb` is adapted from the HuBMAP CCF 3D Reference Object Library (Visible
Human Female, v1), licensed under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Source:
https://github.com/hubmapconsortium/ccf-3d-reference-object-library

Changes: cropped to the belly and pelvis, simplified, smoothed, recolored, and
re-centered by `scripts/build-belly-model.py`. The tubes are drawn thicker than
life. The ureters are redrawn from their center lines, also thicker than life.
The credit line in the app has to stay wherever the model is shown.

The kidney stone and the pregnancy are our own drawings. The stone is drawn at
its reported size. The pregnancy is not to scale.

## The ten `body-*.glb` files

One file per body region, built by `scripts/build-body-models.py` from:

| Source | License | Used for |
|---|---|---|
| BodyParts3D, (c) The Database Center for Life Science | [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en) | Bones, skin, most organs |
| [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), as adapted by [Live Anatomy Atlas](https://github.com/musi27/live-anatomy-atlas) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Ligaments, nerves, small vessels |
| [OpenEar](https://doi.org/10.1038/sdata.2018.297), Sieber and others, 2019, by way of Live Anatomy Atlas | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Eardrum, ear bones, inner ear |
| [Brain for Blender](https://brainder.org/research/brain-for-blender/), Anderson M. Winkler, by way of Z-Anatomy | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Surface of the brain |

Changes: cropped by region, scaled to line up, simplified, smoothed, recolored,
and compressed. These files are shared under CC BY-SA 4.0. The credit line in
the app has to stay wherever they are shown.

The share-alike licenses cover these files and anything adapted from them.
Z-Anatomy also asks apps that use its models to share their code under CC BY-SA.
This app does: see `LICENSE` and the License section of the main README.

`src/injury/outer-straps.json` holds the lines of the outer ankle straps. We drew
them to fit the bones in `body-foot.glb`. They are shared under CC BY-SA 4.0 too.

The ear canal, the space behind the eardrum, the tonsils, the block of skin, and
everything that shows what is wrong (breaks, clots, stones, swelling) are our own
drawings. They are not to scale.
