# FloodMarkerMap

An open sourced map using OpenStreetMaps, Leaflet and Preact. This was intentionally made incredibly light to help save academic server resources, while serving our goal of educating about flood markers, flood history, and geodesy. 

To build, install npm and run

 ```bash
	npm run build
 ```

Before building, insure submit.js is in src/config. I have not uploaded it because it includes the email we have set up in clear text. The perk of building is it hides it. 

The code in submit.js would look like this: 

 ```js
export const SUBMIT_EMAIL = 'email@princeton.edu';
 ```

