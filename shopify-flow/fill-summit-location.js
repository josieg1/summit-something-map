// Shopify Flow "Run code" step: finds a new flag's summit from its product title.
// Setup: docs/store-owner-guide.md. How it works: docs/developer-notes.md.
// One summit per line:  Name;other names|latitude|longitude|feet|Location
// A "?" in front means the name is shared by several peaks, so it only counts
// when the title also names the place, such as "Castle Peak Summit Flag | Colorado".
const SUMMITS = `
Aconcagua;Mount Aconcagua|-32.6532|-70.0109|22838|Mendoza, Argentina
?Adam's Peak;Sri Pada|6.8094|80.4994|7359|Sri Lanka
Agassiz Peak|35.3258|-111.6775|12356|San Francisco Peaks, Arizona
Aiguille du Midi|45.8786|6.8874|12605|Chamonix, France
Algonquin Peak|44.1435|-73.9867|5114|Adirondacks, New York
Alpamayo|-8.8792|-77.6531|19511|Cordillera Blanca, Peru
Alta Peak|36.5905|-118.6634|11204|Sequoia NP, California
Ama Dablam;Mount Ama Dablam|27.8614|86.8614|22349|Khumbu, Nepal
American Fork Twin Peaks|40.5518|-111.6565|11489|Wasatch Range, Utah
Aneto;Pico de Aneto|42.6311|0.6567|11168|Pyrenees, Spain
Angels Landing|37.2692|-112.9469|5790|Zion NP, Utah
Annapurna;Annapurna I;Mount Annapurna|28.5961|83.8203|26545|Nepal
Aoraki / Mount Cook;Aoraki Mount Cook;Mount Cook;Aoraki|-43.595|170.1418|12218|Southern Alps, New Zealand
Arc Dome|38.8324|-117.3529|11778|Toiyabe Range, Nevada
Arthur's Seat|55.9441|-3.1618|823|Edinburgh, Scotland
?Avalanche Peak|44.4894|-110.14|10568|Yellowstone NP, Wyoming
Baboquivari Peak|31.7712|-111.5957|7730|Baboquivari Mountains, Arizona
?Bald Mountain|43.6549|-114.4093|9150|Sun Valley, Idaho
?Baldy Peak|33.9059|-109.5626|11421|White Mountains, Arizona
Banner Peak|37.6964|-119.1947|12942|Ansel Adams Wilderness, California
?Bear Butte|44.4758|-103.4268|4426|Black Hills, South Dakota
Bear Creek Spire|37.3681|-118.7676|13726|Sierra Nevada, California
?Bear Mountain|41.3115|-74.0069|1289|Hudson Highlands, New York
?Bear Peak|39.9603|-105.2951|8461|Boulder, Colorado
Bell Rock|34.8004|-111.7645|4919|Sedona, Arizona
?Ben Lomond|41.3631|-111.9607|9712|Wasatch Range, Utah
?Ben Lomond|56.1903|-4.6331|3196|Highlands, Scotland
Ben Nevis|56.7969|-5.0036|4413|Highlands, Scotland
Bergen Peak|39.666|-105.395|9708|Evergreen, Colorado
?Bishop Peak|35.3023|-120.6977|1559|San Luis Obispo, California
Bison Peak|39.2386|-105.4978|12431|Tarryall Mountains, Colorado
Black Elk Peak;Harney Peak|43.866|-103.5312|7242|Black Hills, South Dakota
Black Mesa|36.9312|-102.9986|4973|Cimarron County, Oklahoma
?Black Mountain|36.9143|-82.8938|4145|Cumberland Mountains, Kentucky
Black Tusk;The Black Tusk|49.975|-123.0436|7608|Garibaldi, Canada
Blanca Peak|37.5776|-105.4856|14351|Sangre de Cristo Range, Colorado
Blood Mountain|34.7398|-83.9371|4458|Blue Ridge Mountains, Georgia
Borah Peak;Mount Borah|44.1374|-113.7811|12662|Lost River Range, Idaho
?Boundary Peak|37.8461|-118.3511|13147|White Mountains, Nevada
Brasstown Bald|34.8742|-83.8106|4784|Blue Ridge Mountains, Georgia
Breakneck Ridge|41.4599|-73.959|1260|Hudson Highlands, New York
Breithorn|45.9411|7.7472|13661|Zermatt, Switzerland
Britton Hill|30.9887|-86.282|345|Walton County, Florida
Broad Peak|35.8117|76.5647|26414|Karakoram, Pakistan / China
Broken Top|44.0828|-121.6994|9175|Cascade Range, Oregon
?Buffalo Mountain|39.6167|-106.1427|12777|Silverthorne, Colorado
Cabezon Peak|35.5991|-107.0955|7786|Sandoval County, New Mexico
Cadillac Mountain|44.3513|-68.2265|1530|Acadia NP, Maine
Cairn Gorm;Cairngorm|57.1166|-3.6435|4081|Cairngorms, Scotland
?Camelback Mountain|33.5151|-111.9618|2704|Phoenix, Arizona
?Camelback Mountain|41.0423|-75.3521|2133|Pocono Mountains, Pennsylvania
Camels Hump;Camel's Hump|44.3195|-72.8863|4083|Green Mountains, Vermont
?Campbell Hill|40.3703|-83.7201|1550|Bellefontaine, Ohio
?Cannon Mountain|44.1566|-71.6988|4080|White Mountains, New Hampshire
?Capitol Peak|39.1502|-107.0827|14137|Elk Mountains, Colorado
Carrauntoohil|51.9993|-9.7429|3407|County Kerry, Ireland
?Cascade Mountain|44.2187|-73.8601|4098|Adirondacks, New York
?Cascade Mountain|51.2283|-115.563|9836|Banff NP, Canada
?Castle Peak|39.0097|-106.8613|14274|Elk Mountains, Colorado
?Castle Peak|44.0396|-114.5859|11815|White Cloud Mountains, Idaho
?Cathedral Peak|37.8478|-119.4056|10916|Yosemite NP, California
?Cathedral Rock|34.8198|-111.7928|4967|Sedona, Arizona
Cayambe|0.025|-77.9883|18996|Ecuador
Cerro Chirripo;Mount Chirripo;Chirripo;Chirripó|9.4841|-83.4887|12533|Costa Rica
Cerro Torre|-49.2928|-73.0983|10262|Patagonia, Argentina
Challenger Point|37.9804|-105.6066|14087|Sangre de Cristo Range, Colorado
Charles Mound|42.5041|-90.2397|1235|Jo Daviess County, Illinois
Charleston Peak;Mount Charleston|36.2715|-115.6956|11916|Spring Mountains, Nevada
Cheaha Mountain;Mount Cheaha|33.4854|-85.8086|2411|Talladega Mountains, Alabama
Chimborazo;Mount Chimborazo|-1.4692|-78.8175|20549|Ecuador
Chimney Tops|35.6294|-83.4778|4724|Great Smoky Mountains NP, Tennessee
Cho Oyu;Mount Cho Oyu|28.0942|86.6608|26864|Nepal / Tibet
Clingmans Dome;Kuwohi;Clingman's Dome|35.5628|-83.4985|6643|Great Smoky Mountains NP, Tennessee
?Cloud Peak|44.3823|-107.1743|13171|Bighorn Mountains, Wyoming
Clouds Rest|37.7678|-119.4892|9931|Yosemite NP, California
?Cone Peak|36.052|-121.4962|5155|Big Sur, California
Conundrum Peak|39.0144|-106.8636|14060|Elk Mountains, Colorado
Cotopaxi;Mount Cotopaxi|-0.6838|-78.4378|19347|Ecuador
Cowles Mountain|32.8127|-117.0319|1593|San Diego, California
Crestone Needle|37.9647|-105.5767|14203|Sangre de Cristo Range, Colorado
Crestone Peak|37.9668|-105.5854|14300|Sangre de Cristo Range, Colorado
Croagh Patrick|53.7597|-9.6594|2507|County Mayo, Ireland
Cucamonga Peak|34.2227|-117.5853|8859|San Gabriel Mountains, California
Culebra Peak|37.1222|-105.1858|14053|Sangre de Cristo Range, Colorado
Delano Peak|38.3691|-112.3713|12169|Tushar Mountains, Utah
Denali;Mount McKinley;Mount Denali|63.0692|-151.007|20310|Alaska, USA
Deseret Peak|40.4594|-112.6263|11031|Stansbury Mountains, Utah
Devils Tower;Devil's Tower|44.5904|-104.7152|5112|Crook County, Wyoming
Dhaulagiri;Dhaulagiri I;Mount Dhaulagiri|28.6983|83.4875|26795|Nepal
Diamond Head;Leahi|21.26|-157.8117|762|Oʻahu, Hawaii
Dom|46.0939|7.8589|14911|Valais, Switzerland
Donner Peak|39.3087|-120.3125|8019|Donner Pass, California
Dragon's Tooth|37.3609|-80.1737|2842|Catawba, Virginia
Dragontail Peak|47.4789|-120.8331|8840|The Enchantments, Washington
Driskill Mountain|32.425|-92.897|535|Bienville Parish, Louisiana
Eagle Cap|45.1636|-117.3016|9572|Wallowa Mountains, Oregon
?Eagle Mountain|47.8973|-90.5606|2301|Boundary Waters, Minnesota
Eiger;The Eiger|46.5775|8.0053|13015|Bernese Alps, Switzerland
El Cajon Mountain|32.9149|-116.8201|3675|San Diego County, California
?El Capitan|31.8775|-104.8582|8085|Guadalupe Mountains NP, Texas
?El Capitan|37.734|-119.6378|7573|Yosemite NP, California
El Diente Peak;El Diente|37.8394|-108.0053|14159|San Juan Mountains, Colorado
?Electric Peak|45.0051|-110.8376|10969|Yellowstone NP, Montana
Ellingwood Point;Ellingwood Peak|37.5825|-105.4926|14048|Sangre de Cristo Range, Colorado
Emigrant Peak|45.2629|-110.7071|10926|Absaroka Range, Montana
Emory Peak|29.2461|-103.3053|7825|Big Bend NP, Texas
Enchanted Rock|30.5065|-98.8188|1825|Hill Country, Texas
Engineer Mountain|37.6992|-107.8067|12968|San Juan Mountains, Colorado
Estes Cone|40.2953|-105.5672|11006|Rocky Mountain NP, Colorado
Fansipan|22.3033|103.775|10312|Vietnam
Fitz Roy;Mount Fitz Roy;Monte Fitz Roy|-49.2714|-73.0433|11171|Patagonia, Argentina / Chile
?Flatiron;The Flatiron|33.4374|-111.4507|4861|Superstition Mountains, Arizona
?Flattop Mountain|40.3087|-105.6901|12324|Rocky Mountain NP, Colorado
?Flattop Mountain|61.0906|-149.6653|3510|Anchorage, Alaska
Forbidden Peak|48.5117|-121.0584|8815|North Cascades NP, Washington
Frary Peak|40.9621|-112.216|6596|Antelope Island, Utah
Freel Peak|38.8574|-119.9001|10886|Lake Tahoe, California
?Fremont Peak|43.1246|-109.6178|13751|Wind River Range, Wyoming
Galdhopiggen;Galdhøpiggen|61.6364|8.3125|8100|Jotunheimen, Norway
Gannett Peak|43.1843|-109.6541|13804|Wind River Range, Wyoming
Gasherbrum II|35.7583|76.6533|26362|Karakoram, Pakistan / China
Gasherbrum I|35.7244|76.6964|26509|Karakoram, Pakistan / China
Gerlachovsky stit;Gerlach;Gerlachovský štít|49.164|20.1339|8711|High Tatras, Slovakia
Giant Mountain|44.1611|-73.7202|4627|Adirondacks, New York
?Glacier Peak|48.1117|-121.1129|10541|North Cascades, Washington
Gothics|44.1277|-73.8574|4736|Adirondacks, New York
Gran Paradiso|45.5172|7.2672|13323|Aosta Valley, Italy
Grand Teton|43.741|-110.8024|13775|Grand Teton NP, Wyoming
Grandeur Peak|40.707|-111.7597|8299|Wasatch Range, Utah
Grandfather Mountain;Calloway Peak|36.1114|-81.811|5946|Blue Ridge Mountains, North Carolina
?Granite Mountain|47.4174|-121.4814|5629|Snoqualmie Pass, Washington
?Granite Peak|45.1634|-109.8076|12799|Beartooth Mountains, Montana
Grays Peak|39.6337|-105.8175|14270|Front Range, Colorado
?Green Mountain|39.9822|-105.3015|8144|Boulder, Colorado
Greyrock Mountain;Greyrock|40.7156|-105.2926|7613|Fort Collins, Colorado
Grossglockner;Großglockner|47.0744|12.6939|12461|Hohe Tauern, Austria
?Grouse Mountain|49.3861|-123.0775|4039|Vancouver, Canada
Guadalupe Peak|31.8913|-104.8605|8751|Guadalupe Mountains NP, Texas
Hagues Peak|40.4847|-105.6458|13560|Rocky Mountain NP, Colorado
Hahns Peak|40.8428|-106.9296|10839|Steamboat Springs, Colorado
Haleakala;Haleakala Crater;Red Hill|20.7098|-156.2537|10023|Haleakalā NP, Hawaii
Half Dome|37.7459|-119.5332|8839|Yosemite NP, California
Hallasan|33.3617|126.5292|6388|Jeju, South Korea
Hallett Peak|40.3028|-105.6858|12713|Rocky Mountain NP, Colorado
Handies Peak|37.913|-107.5044|14048|San Juan Mountains, Colorado
Hawkeye Point|43.4603|-95.7088|1670|Osceola County, Iowa
Hawksbill Mountain;Hawksbill|38.5554|-78.395|4050|Shenandoah NP, Virginia
?Hayden Peak|40.7357|-110.8441|12479|Uinta Mountains, Utah
Helvellyn|54.5272|-3.0164|3117|Lake District, England
Hermit Peak|35.7444|-105.4153|10260|Sangre de Cristo Mountains, New Mexico
Hesperus Mountain|37.4451|-108.089|13232|La Plata Mountains, Colorado
?High Point|41.3209|-74.6615|1803|High Point State Park, New Jersey
Hoosier Hill|40.0003|-84.851|1257|Wayne County, Indiana
Horsetooth Mountain;Horsetooth Rock|40.5396|-105.1967|7255|Fort Collins, Colorado
Hoye-Crest;Backbone Mountain|39.2374|-79.4855|3360|Backbone Mountain, Maryland
Huascaran;Huascarán;Mount Huascaran|-9.1214|-77.6044|22205|Cordillera Blanca, Peru
Huayna Picchu|-13.1572|-72.5469|8835|Machu Picchu, Peru
Huayna Potosi|-16.2625|-68.1544|19974|Bolivia
Humboldt Peak|37.9761|-105.5551|14070|Sangre de Cristo Range, Colorado
Humphreys Peak|35.3464|-111.678|12633|Flagstaff, Arizona
?Hunter Mountain|42.1777|-74.2303|4040|Catskills, New York
Huron Peak|38.9455|-106.4381|14010|Sawatch Range, Colorado
Hvannadalshnukur;Hvannadalshnúkur|64.0142|-16.675|6922|Vatnajökull, Iceland
Hyalite Peak|45.381|-110.9608|10299|Gallatin Range, Montana
Hyndman Peak|43.7491|-114.1311|12009|Pioneer Mountains, Idaho
Illimani|-16.6533|-67.7844|21122|Bolivia
?Iron Mountain|32.9708|-116.9553|2696|Poway, California
Island Peak;Imja Tse|27.9225|86.9361|20305|Khumbu, Nepal
Iztaccihuatl;Iztaccíhuatl;Izta|19.1789|-98.6417|17126|Mexico
James Peak|39.852|-105.6903|13294|Front Range, Colorado
Jerimoth Hill|41.8494|-71.7789|812|Foster, Rhode Island
Jungfrau|46.5367|7.9625|13642|Bernese Alps, Switzerland
Junipero Serra Peak|36.1457|-121.419|5862|Santa Lucia Range, California
K2;Mount K2|35.8808|76.5155|28251|Karakoram, Pakistan / China
Kala Patthar|27.9956|86.8286|18519|Khumbu, Nepal
Kangchenjunga;Kanchenjunga;Mount Kanchenjunga|27.7025|88.1475|28169|Nepal / India
Kazbek;Mount Kazbek|42.6969|44.5186|16512|Caucasus, Georgia
Kebnekaise|67.9031|18.5289|6880|Lapland, Sweden
Kendrick Peak|35.4082|-111.8509|10425|Coconino National Forest, Arizona
Khan Tengri|42.2108|80.175|22999|Tian Shan, Kazakhstan / Kyrgyzstan
Killington Peak;Killington|43.6045|-72.8201|4229|Green Mountains, Vermont
Kings Peak|40.7764|-110.3728|13528|Uinta Mountains, Utah
Kintla Peak|48.9439|-114.1714|10101|Glacier NP, Montana
Kit Carson Peak;Kit Carson Mountain|37.9797|-105.6026|14171|Sangre de Cristo Range, Colorado
Koko Crater;Koko Head|21.2851|-157.6863|1208|Oʻahu, Hawaii
La Malinche;Malinche;Matlalcueye|19.2308|-98.0319|14636|Mexico
La Plata Peak|39.0294|-106.4729|14336|Sawatch Range, Colorado
Laramie Peak|42.2682|-105.4427|10276|Laramie Mountains, Wyoming
Lassen Peak;Mount Lassen|40.4881|-121.5052|10457|Lassen Volcanic NP, California
Lazy Mountain|61.6227|-148.9662|3720|Palmer, Alaska
Leatherman Peak|44.082|-113.7328|12228|Lost River Range, Idaho
Lembert Dome|37.8819|-119.347|9455|Yosemite NP, California
Lenin Peak;Peak Lenin|39.3436|72.8775|23406|Kyrgyzstan / Tajikistan
Lhotse;Mount Lhotse|27.9617|86.9333|27940|Khumbu, Nepal / Tibet
Liberty Bell Mountain;Liberty Bell|48.5152|-120.6582|7720|North Cascades, Washington
?Lion's Head|-33.935|18.3892|2195|Cape Town, South Africa
Little Bear Peak|37.5666|-105.4972|14043|Sangre de Cristo Range, Colorado
Little Tahoma Peak;Little Tahoma|46.8494|-121.7114|11138|Mount Rainier NP, Washington
Lizard Head|37.8359|-107.9507|13113|San Juan Mountains, Colorado
Lobuche East;Lobuche Peak|27.9597|86.7894|20075|Khumbu, Nepal
Lone Eagle Peak|40.0694|-105.6606|11946|Indian Peaks, Colorado
?Lone Mountain|45.2783|-111.4505|11166|Big Sky, Montana
?Lone Peak|40.5263|-111.7552|11253|Wasatch Range, Utah
Longs Peak|40.2549|-105.616|14255|Rocky Mountain NP, Colorado
Looking Glass Rock|35.3039|-82.7934|3970|Pisgah National Forest, North Carolina
?Lookout Mountain|39.729|-105.2374|7377|Golden, Colorado
Machapuchare;Fishtail;Machhapuchhre|28.495|83.9492|22943|Nepal
Mailbox Peak|47.4624|-121.6393|4822|North Bend, Washington
Makalu;Mount Makalu|27.8897|87.0889|27838|Nepal / Tibet
Mammoth Mountain|37.6306|-119.0326|11059|Sierra Nevada, California
Manaslu;Mount Manaslu|28.5497|84.5597|26781|Nepal
Marmolada|46.4344|11.8508|10968|Dolomites, Italy
Maroon Peak;Maroon Bells;South Maroon Peak|39.0707|-106.9889|14163|Elk Mountains, Colorado
Mary's Rock;Marys Rock|38.6501|-78.3175|3514|Shenandoah NP, Virginia
Marys Peak;Mary's Peak|44.5044|-123.5525|4097|Oregon Coast Range, Oregon
Matterhorn|45.9763|7.6586|14692|Zermatt, Switzerland
Mauna Kea|19.8206|-155.4681|13803|Island of Hawaiʻi, Hawaii
Mauna Loa|19.4754|-155.6058|13679|Island of Hawaiʻi, Hawaii
Max Patch|35.7964|-82.9572|4629|Bald Mountains, North Carolina
McAfee Knob|37.3925|-80.037|3197|Catawba, Virginia
Medicine Bow Peak|41.3603|-106.3177|12014|Snowy Range, Wyoming
Mera Peak|27.7094|86.8683|21247|Nepal
Middle Palisade|37.0703|-118.4691|14018|Sierra Nevada, California
Middle Sister|44.1485|-121.784|10047|Three Sisters, Oregon
Middle Teton|43.7299|-110.8113|12809|Grand Teton NP, Wyoming
?Mission Peak|37.5123|-121.8805|2517|Fremont, California
Missouri Mountain|38.9476|-106.3785|14074|Sawatch Range, Colorado
Misti;El Misti|-16.2942|-71.4089|19101|Arequipa, Peru
Monch;Mönch|46.5583|7.9972|13474|Bernese Alps, Switzerland
Mont Blanc;Mount Blanc;Monte Bianco|45.8326|6.8652|15774|France / Italy
Monte Rosa;Dufourspitze|45.9369|7.8669|15203|Switzerland / Italy
Moro Rock|36.5442|-118.7649|6725|Sequoia NP, California
Mount Abraham|44.1204|-72.9361|4006|Green Mountains, Vermont
?Mount Adams|44.3207|-71.2915|5793|White Mountains, New Hampshire
?Mount Adams|46.2024|-121.4909|12281|Cascade Range, Washington
Mount Agung|-8.3433|115.5071|9944|Bali, Indonesia
Mount Alyeska|60.959|-149.0558|3939|Girdwood, Alaska
Mount Antero|38.674|-106.2462|14276|Sawatch Range, Colorado
Mount Apo|6.9875|125.2708|9692|Mindanao, Philippines
Mount Ararat;Ararat|39.7019|44.2983|16854|Turkey
Mount Arvon|46.7557|-88.1552|1979|Huron Mountains, Michigan
Mount Aspiring;Tititea|-44.3839|168.7281|9951|Southern Alps, New Zealand
Mount Assiniboine|50.8697|-115.6508|11864|Canadian Rockies, Canada
Mount Audubon|40.099|-105.6163|13223|Indian Peaks, Colorado
Mount Bachelor|43.9794|-121.6888|9065|Cascade Range, Oregon
Mount Baden-Powell|34.3586|-117.7646|9399|San Gabriel Mountains, California
Mount Baker|48.7768|-121.8145|10781|North Cascades, Washington
Mount Batur|-8.2394|115.3775|5633|Bali, Indonesia
Mount Belford|38.9606|-106.3608|14203|Sawatch Range, Colorado
Mount Bierstadt|39.5828|-105.6686|14066|Front Range, Colorado
Mount Blackburn|61.7319|-143.4393|16390|Wrangell-St. Elias NP, Alaska
Mount Blue Sky;Mount Evans|39.5883|-105.6438|14264|Front Range, Colorado
Mount Bromo|-7.9425|112.953|7641|Java, Indonesia
Mount Bross|39.335|-106.1072|14178|Mosquito Range, Colorado
Mount Cameron|39.3463|-106.1189|14238|Mosquito Range, Colorado
Mount Cameroon|4.217|9.1727|13255|Cameroon
Mount Carrigain|44.0937|-71.4467|4700|White Mountains, New Hampshire
Mount Chocorua|43.9542|-71.2734|3490|White Mountains, New Hampshire
?Mount Cleveland|48.9245|-113.848|10466|Glacier NP, Montana
Mount Columbia|38.9038|-106.2974|14077|Sawatch Range, Colorado
Mount Constance|47.7726|-123.1273|7756|Olympic Mountains, Washington
Mount Constitution|48.6776|-122.8313|2407|Orcas Island, Washington
Mount Craig|35.7776|-82.2618|6647|Black Mountains, North Carolina
Mount Damavand;Damavand|35.955|52.11|18403|Alborz, Iran
Mount Dana|37.8997|-119.2212|13061|Yosemite NP, California
?Mount Davis|39.7859|-79.1766|3213|Allegheny Mountains, Pennsylvania
Mount Democrat|39.3397|-106.1399|14148|Mosquito Range, Colorado
Mount Diablo|37.8816|-121.914|3849|San Francisco Bay Area, California
Mount Eisenhower|44.2407|-71.3502|4760|White Mountains, New Hampshire
Mount Elbert|39.1178|-106.4454|14433|Sawatch Range, Colorado
Mount Elbrus;Elbrus|43.355|42.4392|18510|Caucasus, Russia
?Mount Ellen|38.1097|-110.8138|11522|Henry Mountains, Utah
?Mount Ellen|44.16|-72.9288|4083|Green Mountains, Vermont
Mount Ellinor|47.5215|-123.2607|5944|Olympic Mountains, Washington
Mount Eolus|37.6217|-107.6226|14090|San Juan Mountains, Colorado
Mount Etna;Etna|37.751|14.9934|11014|Sicily, Italy
Mount Everest;Everest|27.9881|86.925|29032|Nepal / Tibet
Mount Fairweather|58.9065|-137.5266|15325|Glacier Bay NP, Alaska
Mount Falcon|39.6296|-105.2304|7851|Morrison, Colorado
Mount Flume|44.1089|-71.6279|4328|White Mountains, New Hampshire
Mount Foraker|62.9606|-151.3987|17400|Denali NP, Alaska
Mount Fuji;Fuji|35.3606|138.7274|12388|Honshu, Japan
Mount Garibaldi|49.8506|-123.0047|8786|British Columbia, Canada
Mount Gould|48.7426|-113.715|9553|Glacier NP, Montana
Mount Graham|32.7017|-109.8715|10724|Pinaleño Mountains, Arizona
Mount Greylock|42.6372|-73.1659|3491|Berkshires, Massachusetts
Mount Guyot|35.7053|-83.2575|6621|Great Smoky Mountains NP, Tennessee
?Mount Hamilton|37.3416|-121.6429|4265|Diablo Range, California
Mount Harvard|38.9243|-106.3207|14424|Sawatch Range, Colorado
Mount Haystack|44.1057|-73.9006|4960|Adirondacks, New York
Mount Healy|63.773|-149.0089|5700|Denali NP, Alaska
Mount Helena|46.5879|-112.0654|5468|Helena, Montana
Mount Hoffmann|37.8467|-119.5106|10855|Yosemite NP, California
Mount Hood|45.3736|-121.696|11249|Oregon, USA
Mount Humphreys|37.27|-118.6717|13992|Sierra Nevada, California
Mount Hunter|62.9491|-151.0916|14573|Denali NP, Alaska
?Mount Ida|40.3718|-105.7794|12880|Rocky Mountain NP, Colorado
Mount Index|47.7743|-121.5804|5991|Cascade Range, Washington
?Mount Jefferson|44.3043|-71.3167|5712|White Mountains, New Hampshire
?Mount Jefferson|44.6742|-121.7995|10497|Cascade Range, Oregon
Mount Juneau|58.3189|-134.4084|3576|Juneau, Alaska
Mount Kailash;Kailash|31.0669|81.3125|21778|Tibet, China
Mount Katahdin;Katahdin|45.9044|-68.9213|5269|Baxter State Park, Maine
Mount Kenya;Batian|-0.1508|37.3075|17057|Kenya
Mount Kilimanjaro;Kilimanjaro|-3.0674|37.3556|19341|Tanzania
Mount Kinabalu;Kinabalu|6.075|116.5583|13435|Sabah, Malaysia
Mount Kineo|45.6997|-69.7338|1789|Moosehead Lake, Maine
Mount Kita;Kita-dake|35.6744|138.2389|10476|Southern Alps, Japan
Mount Kosciuszko;Kosciuszko|-36.4559|148.2636|7310|New South Wales, Australia
Mount Lafayette|44.1608|-71.6445|5249|White Mountains, New Hampshire
Mount Langley|36.5234|-118.2394|14032|Sierra Nevada, California
Mount LeConte;Mount Le Conte|35.6544|-83.4367|6593|Great Smoky Mountains NP, Tennessee
Mount Lemmon|32.4429|-110.7883|9159|Santa Catalina Mountains, Arizona
Mount Liberty|44.1159|-71.642|4459|White Mountains, New Hampshire
?Mount Lincoln|39.3515|-106.1116|14286|Mosquito Range, Colorado
?Mount Lincoln|44.1489|-71.6445|5089|White Mountains, New Hampshire
Mount Lindsey|37.5838|-105.4447|14048|Sangre de Cristo Range, Colorado
Mount Logan|60.5672|-140.4055|19551|Yukon, Canada
Mount Lyell|37.7394|-119.2719|13120|Yosemite NP, California
Mount Madison|44.3288|-71.2768|5367|White Mountains, New Hampshire
Mount Mansfield|44.5437|-72.8143|4395|Green Mountains, Vermont
Mount Marathon|60.1147|-149.5048|4603|Seward, Alaska
Mount Marcy|44.1127|-73.9237|5344|Adirondacks, New York
Mount Massive|39.1875|-106.4757|14421|Sawatch Range, Colorado
Mount McLoughlin|42.4445|-122.3159|9495|Cascade Range, Oregon
Mount Meeker|40.2485|-105.605|13911|Rocky Mountain NP, Colorado
Mount Meru|-3.2467|36.7483|14968|Tanzania
Mount Mitchell|35.765|-82.2652|6684|Black Mountains, North Carolina
Mount Monadnock|42.8611|-72.1083|3165|Jaffrey, New Hampshire
Mount Monroe|44.2552|-71.3214|5371|White Mountains, New Hampshire
Mount Moosilauke;Moosilauke|44.0245|-71.8309|4802|White Mountains, New Hampshire
Mount Moran|43.8351|-110.7764|12610|Grand Teton NP, Wyoming
Mount Morrison|39.6691|-105.2197|7881|Morrison, Colorado
Mount Muir|36.5647|-118.2913|14018|Sierra Nevada, California
?Mount Nebo|39.8217|-111.7603|11928|Wasatch Range, Utah
Mount Ngauruhoe;Mount Doom|-39.1567|175.6322|7516|Tongariro, New Zealand
Mount of the Holy Cross;Holy Cross|39.4666|-106.4817|14011|Sawatch Range, Colorado
Mount Ogden|41.1998|-111.8821|9572|Wasatch Range, Utah
?Mount Olympus;Mytikas|40.0859|22.3583|9570|Greece
?Mount Olympus|40.6566|-111.7709|9026|Wasatch Range, Utah
?Mount Olympus|47.8013|-123.7106|7980|Olympic NP, Washington
Mount Ouray|38.4227|-106.2247|13971|Sawatch Range, Colorado
?Mount Owen|43.7469|-110.7974|12933|Grand Teton NP, Wyoming
Mount Oxford|38.9648|-106.3388|14160|Sawatch Range, Colorado
Mount Parnassus|39.7201|-105.8226|13574|Front Range, Colorado
Mount Peale|38.4383|-109.2292|12721|La Sal Mountains, Utah
Mount Pico;Pico;Montanha do Pico|38.4686|-28.3992|7713|Azores, Portugal
Mount Pierce|44.2265|-71.366|4310|White Mountains, New Hampshire
Mount Pilchuck|48.0578|-121.7978|5324|Cascade Range, Washington
?Mount Pisgah|35.4257|-82.7568|5721|Blue Ridge Mountains, North Carolina
Mount Princeton|38.7492|-106.2424|14204|Sawatch Range, Colorado
Mount Pulag;Pulag|16.5975|120.8986|9602|Luzon, Philippines
Mount Rainier|46.8529|-121.7604|14411|Washington, USA
Mount Rinjani;Rinjani|-8.4114|116.4574|12224|Lombok, Indonesia
Mount Ritter|37.689|-119.1996|13149|Ansel Adams Wilderness, California
Mount Roberts|58.2866|-134.3268|3819|Juneau, Alaska
Mount Robson|53.1106|-119.1564|12972|British Columbia, Canada
Mount Rogers|36.66|-81.545|5729|Blue Ridge Mountains, Virginia
Mount Roraima;Roraima|5.1433|-60.7622|9219|Venezuela / Guyana / Brazil
?Mount Rose|39.3438|-119.9179|10785|Carson Range, Nevada
Mount Rundle|51.1244|-115.4708|9672|Banff, Canada
Mount Russell|36.5907|-118.289|14094|Sierra Nevada, California
Mount Saint Elias|60.2923|-140.9314|18008|Wrangell-St. Elias NP, Alaska
Mount San Antonio;Mount Baldy|34.2891|-117.6461|10064|San Gabriel Mountains, California
Mount Sanford|62.2152|-144.1287|16237|Wrangell-St. Elias NP, Alaska
Mount Sanitas|40.0364|-105.3061|6863|Boulder, Colorado
?Mount Scott|34.7442|-98.5319|2464|Wichita Mountains, Oklahoma
?Mount Scott|42.9229|-122.016|8929|Crater Lake NP, Oregon
Mount Sentinel|46.8523|-113.9635|5158|Missoula, Montana
Mount Shasta;Shasta|41.4092|-122.1949|14179|Cascade Range, California
Mount Shavano|38.619|-106.2392|14236|Sawatch Range, Colorado
Mount Sherman|39.225|-106.1697|14036|Mosquito Range, Colorado
Mount Shuksan|48.8311|-121.603|9131|North Cascades NP, Washington
Mount Sill|37.096|-118.5034|14159|Sierra Nevada, California
Mount Sinai;Jabal Musa|28.5394|33.9753|7497|Sinai, Egypt
Mount Siyeh|48.7284|-113.65|10014|Glacier NP, Montana
Mount Si|47.5078|-121.7399|4167|North Bend, Washington
Mount Skylight|44.0996|-73.931|4926|Adirondacks, New York
Mount Sneffels|38.0038|-107.7923|14150|San Juan Mountains, Colorado
Mount Sniktau|39.6784|-105.8575|13234|Front Range, Colorado
Mount Sopris|39.263|-107.1758|12965|Elk Mountains, Colorado
Mount Spokane|47.9237|-117.1123|5883|Selkirk Mountains, Washington
Mount St. Helens|46.1912|-122.1944|8363|Cascade Range, Washington
Mount Stanley;Margherita Peak|0.3858|29.8717|16763|Uganda / DR Congo
Mount Storm King|48.0553|-123.7408|4534|Olympic NP, Washington
Mount Stuart|47.475|-120.9022|9415|Cascade Range, Washington
Mount Sunflower|39.022|-102.0372|4039|Wallace County, Kansas
Mount Takao|35.6251|139.2436|1965|Tokyo, Japan
Mount Tallac|38.9059|-120.0988|9739|Lake Tahoe, California
Mount Tamalpais|37.924|-122.5969|2571|Marin County, California
Mount Tammany|40.9696|-75.1105|1526|Delaware Water Gap, New Jersey
Mount Taranaki|-39.2968|174.0634|8261|New Zealand
Mount Tate;Tateyama|36.5758|137.6197|9892|Northern Alps, Japan
Mount Taylor|35.2389|-107.6086|11305|San Mateo Mountains, New Mexico
Mount Temple|51.3508|-116.2069|11624|Banff NP, Canada
Mount Thielsen|43.1524|-122.0667|9182|Cascade Range, Oregon
Mount Timpanogos|40.3908|-111.6458|11752|Wasatch Range, Utah
Mount Tukuhnikivatz|38.4394|-109.26|12482|La Sal Mountains, Utah
Mount Tyndall|36.6557|-118.3373|14025|Sierra Nevada, California
Mount Vesuvius;Vesuvius|40.8214|14.4264|4203|Naples, Italy
Mount Washburn|44.7976|-110.4339|10243|Yellowstone NP, Wyoming
Mount Washington|44.2706|-71.3033|6288|White Mountains, New Hampshire
?Mount Washington|44.3322|-121.8386|7794|Cascade Range, Oregon
Mount Whitney|36.5785|-118.2923|14505|Sierra Nevada, California
Mount Williamson|36.656|-118.3111|14379|Sierra Nevada, California
?Mount Wilson|34.2237|-118.0616|5710|San Gabriel Mountains, California
?Mount Wilson|37.8392|-107.9916|14252|San Juan Mountains, Colorado
Mount Woodson|33.0087|-116.9707|2894|Poway, California
Mount Wrangell|62.0058|-144.0182|14163|Wrangell-St. Elias NP, Alaska
Mount Wrightson|31.6959|-110.8481|9456|Santa Rita Mountains, Arizona
Mount Yale|38.8442|-106.3139|14196|Sawatch Range, Colorado
Mount Yari;Yarigatake|36.3419|137.6475|10433|Northern Alps, Japan
Mount Zirkel|40.8312|-106.6632|12180|Park Range, Colorado
Mulhacen;Mulhacén|37.0534|-3.3115|11414|Sierra Nevada, Spain
Musala|42.1792|23.5853|9596|Rila, Bulgaria
Muztagh Ata|38.2783|75.1161|24757|Xinjiang, China
Nanda Devi|30.3758|79.9708|25643|Uttarakhand, India
Nanga Parbat|35.2375|74.5892|26660|Himalayas, Pakistan
Neahkahnie Mountain;Neahkahnie|45.7469|-123.9519|1680|Oregon Coast, Oregon
Nevado de Toluca|19.1017|-99.7678|15354|Mexico
North Arapaho Peak|40.0266|-105.6507|13502|Indian Peaks, Colorado
North Dome|37.7569|-119.56|7546|Yosemite NP, California
North Maroon Peak|39.0761|-106.9871|14019|Elk Mountains, Colorado
North Palisade|37.0942|-118.5144|14248|Sierra Nevada, California
North Sister|44.1666|-121.7721|10085|Three Sisters, Oregon
Observation Point|37.2782|-112.9403|6507|Zion NP, Utah
Ojos del Salado|-27.1092|-68.5414|22615|Argentina / Chile
Old Rag Mountain;Old Rag|38.5517|-78.316|3284|Shenandoah NP, Virginia
Old Speck Mountain;Old Speck|44.5709|-70.9538|4170|Mahoosuc Range, Maine
Olomana;Mount Olomana|21.3612|-157.7506|1643|Oʻahu, Hawaii
Organ Needle|32.3452|-106.562|8980|Organ Mountains, New Mexico
Pacific Peak|39.4231|-106.1232|13950|Tenmile Range, Colorado
Panorama Point|41.0077|-104.0315|5424|Kimball County, Nebraska
Pfeifferhorn;Little Matterhorn|40.5336|-111.706|11326|Wasatch Range, Utah
?Picacho Peak|32.6354|-111.4012|3374|Picacho Peak State Park, Arizona
Pico de Orizaba;Citlaltepetl;Citlaltépetl;Mount Orizaba|19.0303|-97.2681|18491|Mexico
Pico Duarte|19.023|-70.998|10174|Dominican Republic
Piestewa Peak;Squaw Peak|33.5473|-112.0209|2610|Phoenix, Arizona
Pikes Peak|38.8409|-105.0423|14109|Front Range, Colorado
?Pilot Mountain|36.34|-80.4746|2421|Pilot Mountain State Park, North Carolina
?Pinnacle Mountain|34.8417|-92.4858|1011|Pinnacle Mountain State Park, Arkansas
?Pinnacle Peak|46.7578|-121.7325|6562|Mount Rainier NP, Washington
Pioneer Peak|61.4747|-149.0317|6398|Chugach Mountains, Alaska
Piz Bernina|46.3825|9.9081|13284|Graubünden, Switzerland
Point Lenana|-0.1531|37.315|16355|Mount Kenya, Kenya
Poon Hill|28.4|83.6892|10531|Nepal
Popocatepetl;Popocatépetl|19.0225|-98.6278|17694|Mexico
Provo Peak|40.2442|-111.557|11068|Wasatch Range, Utah
Puncak Jaya;Carstensz Pyramid|-4.0789|137.1583|16024|Papua, Indonesia
?Pyramid Peak|38.8449|-120.1578|9984|Desolation Wilderness, California
?Pyramid Peak|39.0717|-106.95|14025|Elk Mountains, Colorado
Quandary Peak|39.3972|-106.1064|14265|Tenmile Range, Colorado
Rabun Bald|34.9654|-83.2998|4696|Blue Ridge Mountains, Georgia
?Rainbow Mountain;Vinicunca|-13.8694|-71.3031|16522|Cusco, Peru
Ras Dashen|13.2367|38.3725|14928|Simien Mountains, Ethiopia
Redcloud Peak|37.941|-107.4217|14041|San Juan Mountains, Colorado
?Reynolds Mountain;Mount Reynolds|48.6715|-113.7237|9125|Glacier NP, Montana
Roan Mountain;Roan High Knob|36.1046|-82.1223|6286|Roan Mountain, Tennessee
Roys Peak;Roy's Peak|-44.694|169.049|5177|Wānaka, New Zealand
Ruby Dome|40.6214|-115.4758|11387|Ruby Mountains, Nevada
Rucu Pichincha|-0.1628|-78.5675|15413|Quito, Ecuador
Rysy|49.1794|20.0883|8199|High Tatras, Poland / Slovakia
Sacagawea Peak|45.8957|-110.9685|9665|Bridger Range, Montana
Sacajawea Peak|45.245|-117.2928|9838|Wallowa Mountains, Oregon
?Saddle Mountain|45.9689|-123.6851|3288|Oregon Coast Range, Oregon
Sajama;Nevado Sajama|-18.1081|-68.8825|21463|Bolivia
San Gorgonio Mountain;Mount San Gorgonio;San Gorgonio|34.0992|-116.8247|11503|San Bernardino Mountains, California
San Jacinto Peak;Mount San Jacinto;San Jacinto|33.8148|-116.6795|10834|San Jacinto Mountains, California
San Luis Peak|37.9868|-106.9313|14022|San Juan Mountains, Colorado
Sandia Crest|35.2101|-106.4495|10679|Sandia Mountains, New Mexico
Santa Fe Baldy|35.8322|-105.7581|12632|Sangre de Cristo Mountains, New Mexico
?Sassafras Mountain|35.0651|-82.7776|3553|Blue Ridge Mountains, South Carolina
Scafell Pike|54.4542|-3.2116|3209|Lake District, England
Scotchman Peak|48.189|-116.0813|7009|Cabinet Mountains, Idaho
Scotts Bluff|41.838|-103.699|4649|Scotts Bluff National Monument, Nebraska
Seneca Rocks|38.8354|-79.3667|2200|Seneca Rocks, West Virginia
Sentinel Dome|37.723|-119.5843|8127|Yosemite NP, California
?Sharp Top|37.4335|-79.6048|3862|Peaks of Otter, Virginia
Ship Rock;Shiprock|36.6878|-108.8358|7177|Navajo Nation, New Mexico
Shishapangma|28.3533|85.7786|26335|Tibet, China
Sierra Blanca Peak;Sierra Blanca|33.3743|-105.8088|11981|Sacramento Mountains, New Mexico
?Signal Hill;Mount Magazine;Magazine Mountain|35.1673|-93.645|2753|Mount Magazine State Park, Arkansas
?Signal Peak|37.3194|-113.4922|10365|Pine Valley Mountains, Utah
?Slide Mountain|41.9991|-74.3858|4180|Catskills, New York
Snowmass Mountain|39.1187|-107.0664|14099|Elk Mountains, Colorado
South Arapaho Peak|40.0196|-105.6498|13397|Indian Peaks, Colorado
South Boulder Peak|39.9536|-105.2994|8549|Boulder, Colorado
South Sister|44.1035|-121.7695|10358|Three Sisters, Oregon
South Teton|43.7187|-110.8185|12519|Grand Teton NP, Wyoming
Spanish Peaks;West Spanish Peak|37.3756|-104.9937|13626|Spanish Peaks, Colorado
?Split Mountain|37.021|-118.4225|14064|Sierra Nevada, California
Springer Mountain|34.6266|-84.1935|3780|Blue Ridge Mountains, Georgia
Spruce Knob|38.6998|-79.5328|4863|Allegheny Mountains, West Virginia
?Square Top Mountain|39.5926|-105.7639|13794|Front Range, Colorado
Static Peak|43.6826|-110.8164|11303|Grand Teton NP, Wyoming
Steens Mountain|42.6356|-118.5763|9733|Harney County, Oregon
Stok Kangri|33.9864|77.4422|20135|Ladakh, India
?Stone Mountain|33.806|-84.1459|1686|Stone Mountain, Georgia
Stratton Mountain|43.0863|-72.9249|3940|Green Mountains, Vermont
?Sugarloaf Mountain;Pao de Acucar|-22.9492|-43.1567|1299|Rio de Janeiro, Brazil
?Sugarloaf Mountain|39.2626|-77.3936|1282|Frederick County, Maryland
?Sugarloaf Mountain|45.0317|-70.3133|4250|Carrabassett Valley, Maine
?Sunlight Peak|37.6273|-107.5958|14065|San Juan Mountains, Colorado
Sunshine Peak|37.9227|-107.4256|14007|San Juan Mountains, Colorado
Tabeguache Peak|38.6256|-106.2506|14162|Sawatch Range, Colorado
?Table Mountain|-33.9622|18.4135|3563|Cape Town, South Africa
?Table Mountain|43.7466|-110.8519|11106|Teton Range, Wyoming
Tajumulco;Volcan Tajumulco|15.0439|-91.9036|13789|Guatemala
Taum Sauk Mountain|37.5713|-90.7292|1772|Ozarks, Missouri
Teewinot Mountain;Mount Teewinot|43.7469|-110.7797|12330|Grand Teton NP, Wyoming
Teide;Mount Teide;El Teide;Pico del Teide|28.2723|-16.6425|12188|Tenerife, Spain
Telescope Peak|36.1698|-117.0893|11049|Death Valley NP, California
The West Temple;West Temple|37.2109|-113.0206|7810|Zion NP, Utah
Third Flatiron;Flatirons;Boulder Flatirons|39.98729|-105.29331|7220|Boulder, Colorado
?Thompson Peak|44.1413|-115.0101|10751|Sawtooth Range, Idaho
Three Fingered Jack|44.479|-121.8433|7841|Cascade Range, Oregon
Timms Hill|45.4508|-90.1953|1951|Price County, Wisconsin
Tofana di Rozes|46.5369|12.05|10581|Dolomites, Italy
Torreys Peak|39.64267|-105.82108|14267|Front Range, Colorado
Toubkal;Mount Toubkal;Jbel Toubkal|31.0597|-7.915|13671|High Atlas, Morocco
?Trapper Peak|45.8896|-114.2976|10157|Bitterroot Range, Montana
Triglav;Mount Triglav|46.3783|13.8367|9396|Julian Alps, Slovenia
Truchas Peak;South Truchas Peak|35.9624|-105.6452|13108|Sangre de Cristo Mountains, New Mexico
Turtlehead Mountain;Turtlehead Peak|36.1803|-115.4457|6323|Red Rock Canyon, Nevada
Twin Sisters Peaks;Twin Sisters|40.2886|-105.5174|11428|Rocky Mountain NP, Colorado
Uncompahgre Peak|38.0717|-107.4621|14309|San Juan Mountains, Colorado
Vestal Peak|37.6894|-107.6027|13864|San Juan Mountains, Colorado
Villarrica|-39.42|-71.9397|9341|Chile
Vinson Massif;Mount Vinson|-78.5255|-85.6172|16050|Antarctica
Volcan Acatenango;Acatenango;Mount Acatenango|14.5009|-90.8757|13045|Guatemala
Volcan Baru;Baru|8.8089|-82.5425|11398|Panama
Weavers Needle|33.433|-111.3708|4553|Superstition Mountains, Arizona
Weisshorn|46.1014|7.7161|14780|Valais, Switzerland
Wetterhorn Peak|38.0606|-107.5109|14021|San Juan Mountains, Colorado
?Wheeler Peak|36.5569|-105.4167|13161|Taos, New Mexico
?Wheeler Peak|38.9858|-114.314|13065|Great Basin NP, Nevada
?White Butte|46.387|-103.3026|3506|Slope County, North Dakota
White Mountain Peak;White Mountain|37.634|-118.2556|14252|White Mountains, California
Whiteface Mountain|44.3659|-73.9031|4867|Adirondacks, New York
?Wilson Peak|37.8603|-107.9847|14023|San Juan Mountains, Colorado
Wind River Peak|42.708|-109.1284|13197|Wind River Range, Wyoming
Windom Peak|37.6213|-107.5918|14093|San Juan Mountains, Colorado
Woodall Mountain|34.7877|-88.2419|806|Tishomingo County, Mississippi
Ypsilon Mountain|40.4572|-105.6813|13514|Rocky Mountain NP, Colorado
Yr Wyddfa / Snowdon;Snowdon;Yr Wyddfa;Mount Snowdon|53.0685|-4.0763|3560|Eryri, Wales
Yushan;Jade Mountain;Mount Jade|23.47|120.9572|12966|Taiwan
Zugspitze|47.4211|10.9853|9718|Bavaria, Germany
`;

const STATES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming';

// Lower case, no accents or punctuation, and "Mt." spelled out, so titles and list names compare equal.
function clean(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ø/gi, 'o')
    .toLowerCase().replace(/['’‘`ʻ]/g, '').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bmt\b/g, 'mount').replace(/\bmtn\b/g, 'mountain').replace(/\bst\b/g, 'saint')
    .replace(/\bnp\b/g, 'national park').trim();
}

const hasWords = (text, words) => (' ' + text + ' ').includes(' ' + words + ' ');

export default function main(input) {
  const none = { name: '', lat: '', lng: '', elevation: '', location: '' };
  const raw = String(input.product.title || '').replace(/&#124;/g, '|').replace(/&amp;/g, '&');
  if (!/\bflags?\b/i.test(raw) || /\b(sticker|shirt|t-shirt|tee|hoodie|hat|patch|magnet)s?\b/i.test(raw)) {
    return { status: 'not a flag', ...none };
  }

  const stateNames = {};
  STATES.split(',').forEach((s) => { stateNames[s.slice(0, 2)] = clean(s.slice(3)); });

  const summits = SUMMITS.trim().split('\n').map((line) => {
    const [names, lat, lng, elevation, location] = line.replace(/^\?/, '').split('|');
    const all = names.split(';');
    return {
      name: all[0], lat, lng, elevation, location,
      needsPlace: line[0] === '?',
      keys: all.map(clean),
      places: location.split(/,|\//).map(clean),
      // the state or countries: the last part of the location, skipping "USA"
      regions: location.replace(/, USA$/, '').split(',').pop().split('/').map(clean),
    };
  });
  const regions = new Set(Object.values(stateNames));
  summits.forEach((s) => s.regions.forEach((r) => regions.add(r)));

  // "Mt. Hood Summit Flag – Oregon's Highpoint" has two parts; any one of them can be the name.
  const parts = raw.split(/[|–—:(),]|\s-\s/).map((part) => clean(part)
    .replace(/\b(summit )?flags?\b.*$/, '').replace(/ with .*$/, '').replace(/ summit$/, ' ')
    .replace(/^the /, '').trim()).filter(Boolean);

  // Every place the title mentions, leaving out the summit's own name ("Mount Washington").
  const abbreviations = (raw.match(/\b[A-Z]{2}\b/g) || []).map((a) => stateNames[a]).filter(Boolean);
  function placesNamed(summit) {
    let text = clean(raw).replace(/\b([a-z]+)s (highpoint|highest)/g, '$1 $2');
    summit.keys.forEach((k) => { text = (' ' + text + ' ').replace(' ' + k + ' ', ' | '); });
    const found = new Set(abbreviations);
    [...regions].sort((a, b) => b.length - a.length).forEach((r) => {
      if (hasWords(text, r)) { found.add(r); text = (' ' + text + ' ').split(' ' + r + ' ').join(' | '); }
    });
    return { found, text };
  }

  const matches = summits.filter((s) => {
    if (!s.keys.some((k) => parts.includes(k))) return false;
    const { found, text } = placesNamed(s);
    const agrees = s.regions.some((r) => found.has(r));
    if (found.size && !agrees) return false;
    return !s.needsPlace || agrees || s.places.some((p) => hasWords(text, p));
  });

  if (matches.length !== 1) return { status: 'needs location', ...none };
  const { name, lat, lng, elevation, location } = matches[0];
  return { status: 'found', name, lat, lng, elevation, location };
}
