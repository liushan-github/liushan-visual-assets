# Surface data for the 3D sandbox

The textures are bundled for offline use. The imagery is historical. Orbital positions, illumination, cloud drift and the vertical exaggeration on the relief map are illustrative.

* [Blue Marble Next Generation, August 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) from NASA Earth Observatory. Surface colour with topography and bathymetry.
* [Blue Marble, cloud coverage](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) by Reto Stöckli, NASA Earth Observatory.
* [Earth at Night, 2012](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) from NASA Earth Observatory and the Suomi NPP VIIRS team.
* [Elevation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/) by Jesse Allen, NASA Earth Observatory, using GEBCO data produced by the British Oceanographic Data Centre.

## Original source files

- https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/august/world.topo.bathy.200408.3x5400x2700.jpg
- https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg
- https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/79000/79765/dnb_land_ocean_ice.2012.3600x1800.jpg
- https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/topography/gebco_08_rev_elev_5400x2700.jpg

## Night illumination for close views

The single-channel light field in `blackMarble.jpg` is sampled from [NASA Earth Observatory, Earth at Night 2016, grayscale](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), imagery by Joshua Stevens using Suomi NPP VIIRS data from Miguel Román, NASA GSFC. The 13,500 × 6,750 image was reduced to 8,192 × 4,096 for the offline renderer. The lighting colours, individual sub-pixel lamps, communications and clouds are simulated.

- https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg
