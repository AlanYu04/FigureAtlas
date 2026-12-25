'use strict';
// Conceptual examples. Each label has a distinct follow-up action for the routing plate.
const cases=`Transit delays|bus|Trip log|Trip ID|Stop times,Vehicle GPS,Timetable|Stops in order?|Travel intervals|Traffic>Inspect segment,Boarding>Check dwell,Detour>Review route|Dispatch log|Check reroutes
Birdsong|bird|Field clip|Clip ID|Audio,Site notes,Time of day|No clipping?|Pitch contours|Call>Log contact,Song>Count phrases,Noise>Mark intrusion|Field journal|Replay at half speed
Rail monitoring|bullet-train|Track window|Track section|Vibration,Wheel speed|Speed steady?|Band energies|Joint>Locate joint,Curve>Check curvature,Switch>Verify junction,Other>Request inspection|Track map|Check sensor offset
Robot grasping|robot|Grasp trial|Attempt ID|Wrist force,Grip width,Tool pose,RGB frame|Pose tracked?|Force profiles|Slip>Revisit friction,Miss>Check alignment,Stable>Log hold|Side camera|Review contact
Landform mapping|world-map|Terrain patch|Tile number|Elevation,Slope,Drainage|Grid aligned?|Slope histograms|Ridge>Trace crest,Valley>Trace channel,Plain>Outline flats|Contour map|Check tile edges
Sky survey|telescope|Sky cutout|Exposure ID|Image,Exposure log,Pointing|Stars in focus?|Light profiles|Star>Fit light profile,Galaxy>Estimate shape,Trail>Trace streak,Artifact>Flag exposure|Second exposure|Check pointing
Room acoustics|microphone|Room sample|Room ID|Mic recording,Test signal|Signal unclipped?|Echo envelopes|Dry>Check absorption,Reverb>Measure decay,Echo>Locate reflection|Room plan|Check mic position
Guitar technique|guitar|Note event|Note onset|Pitch,Amplitude,Pick motion|Onset detected?|Pitch trajectories|Bend>Track pitch rise,Vibrato>Measure rate,Slide>Track endpoints,Pluck>Inspect attack|Fretboard view|Replay the note
Forest inventory|evergreen-tree|Crown patch|Tree ID|Aerial photo,Height model,Plot boundary|Crown visible?|Crown textures|Conifer>Check needles,Broadleaf>Check leaves,Bare>Mark for revisit|Ground photo|Check crown boundary
Power tracking|battery|Power window|Meter ID|Voltage,Current,Mode flag|Clock synced?|Power curves|Idle>Estimate baseline,Load>Identify peak,Charge>Check duration|Device log|Recheck timestamps
Rainfall mapping|cloud-with-rain|Rain event|Station hour|Radar tile,Rain gauge,Wind speed,Time stamp|Gauge online?|Rainfall traces|Shower>Mark onset,Drizzle>Trace duration,Storm>Track motion|Nearby station|Check radar offset
Book indexing|books|Page scan|Page number|Page image,OCR text|Text legible?|Layout features|Index>Extract entries,Chapter>Record heading,Figure>Link caption,Table>Read cells|Printed edition|Recheck margins
Photo curation|camera|Image record|Photo ID|Thumbnail,Lens data,Capture time|Image readable?|Color histograms|Portrait>Locate face,Landscape>Trace horizon,Detail>Mark subject|Full image|Inspect original crop
Video editing|movie-camera|Shot segment|Shot ID|Key frames,Motion vectors,Audio track|Frames ordered?|Motion trajectories|Pan>Track direction,Zoom>Estimate scale,Static>Choose keyframe,Cut>Mark boundary|Source footage|Inspect adjacent shots
Earth observation|satellite|Satellite tile|Orbit and tile|Optical bands,Cloud mask,Sun angle|Sky clear?|Spectral ratios|Water>Trace shore,Urban>Map blocks,Plants>Find canopy,Bare>Map soil|Surface map|Inspect shadow mask
Parcel routing|delivery-truck|Parcel record|Parcel ID|Order scan,Route log,Delivery scan|Address valid?|Scan sequences|Delivered>Verify receipt,Delayed>Check depot,Returned>Review reason|Courier report|Trace missing scan
Coastal surveys|water-wave|Shore transect|Transect ID|Wave height,Tide phase,Shore profile|Tide known?|Profile gradients|Cliff>Map edge,Beach>Estimate width,Dune>Trace crest,Reef>Locate boundary|Field sketch|Check tide correction
Sailing analysis|sailboat|Race interval|Race leg|Boat speed,Heading,Wind vector|Wind measured?|Relative angles|Tack>Trace turn,Gybe>Trace stern,Reach>Measure speed|Deck footage|Check wind direction
Flight logs|airplane|Flight window|Flight ID|Airspeed,Altitude,Time stamp|Clock synced?|Vertical speed|Climb>Trace ascent,Cruise>Locate plateau,Descent>Trace approach,Ground>Mark taxi|Flight logbook|Check phase boundary
Language maps|globe-showing-asia-australia|Name record|Place ID|Local spelling,Map spelling|Names decoded?|Letter sequences|Exact>Keep spelling,Variant>Link forms,Ambiguous>Consult gazetteer|Local atlas|Inspect diacritics
Radio astronomy|satellite-antenna|Radio spectrum|Scan ID|Power trace,Antenna angle,Scan time|Gain stable?|Spectral peaks|Line>Measure width,Continuum>Estimate slope,Artifact>Flag channel|Reference scan|Check gain drift
Piano practice|musical-keyboard|Phrase take|Measure ID|Key events,Score,Pedal motion,Tempo|Beats aligned?|Onset intervals|Early>Mark anticipation,Late>Mark lag,Even>Keep tempo|Metronome track|Check first beat
Pollinator visits|honeybee|Visit clip|Flower ID|Video frame,Visit time|Flower visible?|Wing motion|Hover>Time approach,Land>Log contact,Leave>Mark departure|Observer log|Check occlusions
Trail navigation|compass|Trail segment|Trail ID|GPS track,Elevation,Heading|Path continuous?|Turn sequences|Fork>Record branches,Bend>Measure angle,Straight>Measure distance,Loop>Mark return|Trail guide|Inspect GPS gap
Glacier mapping|snow-capped-mountain|Ice patch|Survey tile|Aerial view,Elevation,Survey date,Sun angle|Snow visible?|Surface textures|Ice>Mark extent,Rock>Trace boundary,Shadow>Check relief|Slope map|Inspect sun angle`;
module.exports=cases.split('\n').map(row=>{
  const [topic,glyph,unit,key,channels,test,feature,routes,evidence,repair]=row.split('|');
  return {topic,glyph,unit,key,channels:channels.split(','),test,feature,
    routes:routes.split(',').map(pair=>pair.split('>')),evidence,repair};
});
