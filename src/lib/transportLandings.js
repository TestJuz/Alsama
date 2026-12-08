import { shuttleRoutes } from "./shuttles";
import { privateTransportRoutes } from "./privateTransportRates";

const shared = [
  [
    "san-jose-jaco",
    "San José / SJO",
    "Jacó",
    "Pacific beach stays; confirm your pickup and hotel before travelling.",
    "Estancias en el Pacífico; confirma la recogida y el hotel antes de viajar.",
    "Séjours sur le Pacifique : confirmez la prise en charge et l’hôtel."
  ],
  [
    "san-jose-manuel-antonio",
    "San José / SJO",
    "Manuel Antonio",
    "For stays near Quepos and the national park; tell us the exact hotel location.",
    "Para hospedajes cerca de Quepos y el parque nacional; indica el hotel exacto.",
    "Pour les séjours près de Quepos et du parc national : indiquez l’hôtel exact."
  ],
  [
    "san-jose-arenal",
    "San José / SJO",
    "La Fortuna / Arenal",
    "For volcano and hot-spring stays; confirm whether your accommodation is in town or farther from the centre.",
    "Para visitas al volcán y aguas termales; confirma si el hospedaje está en el centro o fuera de él.",
    "Pour le volcan et les sources chaudes : précisez si l’hôtel est en ville ou en périphérie."
  ],
  [
    "san-jose-monteverde",
    "San José / SJO",
    "Monteverde",
    "Mountain roads can affect arrival times; plan your onward activities with a buffer.",
    "Las vías de montaña pueden afectar la hora de llegada; deja margen para otras actividades.",
    "Les routes de montagne peuvent affecter l’arrivée : prévoyez une marge avant vos activités."
  ],
  [
    "san-jose-limon",
    "San José",
    "Limón",
    "For Caribbean coast travel; confirm the final drop-off and any onward connection.",
    "Para viajar al Caribe; confirma el punto final y las conexiones posteriores.",
    "Pour la côte caraïbe : confirmez la destination finale et les correspondances."
  ],
  [
    "jaco-san-jose",
    "Jacó",
    "San José / SJO",
    "For airport departures, provide your flight time so we can check whether the schedule fits.",
    "Para salidas aéreas, indica la hora de vuelo para comprobar si el horario es adecuado.",
    "Pour un départ en avion, indiquez l’heure du vol afin de vérifier la correspondance."
  ],
  [
    "manuel-antonio-san-jose",
    "Manuel Antonio",
    "San José / SJO",
    "If travelling from Quepos or a hillside hotel, check the pickup point when requesting.",
    "Si viajas desde Quepos o un hotel en la montaña, confirma el punto de recogida.",
    "Depuis Quepos ou un hôtel en hauteur, confirmez le point de prise en charge."
  ],
  [
    "arenal-san-jose",
    "La Fortuna / Arenal",
    "San José / SJO",
    "Leave enough time between the scheduled transfer and your flight; mountain traffic varies.",
    "Deja suficiente margen entre el traslado y el vuelo; el tráfico de montaña varía.",
    "Prévoyez assez de temps entre le transfert et le vol : la circulation en montagne varie."
  ],
  [
    "monteverde-san-jose",
    "Monteverde",
    "San José / SJO",
    "Share your hotel and flight details so we can confirm a practical pickup plan.",
    "Comparte el hotel y el vuelo para confirmar un plan de recogida adecuado.",
    "Communiquez votre hôtel et votre vol pour confirmer la prise en charge."
  ],
  [
    "monteverde-jaco",
    "Monteverde",
    "Jacó",
    "Connect a cloud forest stay with the Central Pacific coast; confirm both hotels.",
    "Conecta el bosque nuboso con el Pacífico Central; confirma ambos hoteles.",
    "Reliez la forêt nuageuse au Pacifique central : confirmez les deux hôtels."
  ]
];
const privateRoutes = [
  [
    "san-jose-to-jaco",
    "SAN_JOSE",
    "Jaco San Jose",
    "San José",
    "Jacó",
    "Pacific beach stays; confirm your pickup and hotel before travelling.",
    "Estancias en el Pacífico; confirma la recogida y el hotel antes de viajar.",
    "Séjours sur le Pacifique : confirmez la prise en charge et l’hôtel."
  ],
  [
    "san-jose-to-manuel-antonio",
    "SAN_JOSE",
    "Manuel Antonio",
    "San José",
    "Manuel Antonio",
    "For stays near Quepos and the national park; tell us the exact hotel location.",
    "Para hospedajes cerca de Quepos y el parque nacional; indica el hotel exacto.",
    "Pour les séjours près de Quepos et du parc national : indiquez l’hôtel exact."
  ],
  [
    "san-jose-to-la-fortuna",
    "SAN_JOSE",
    "Arenal",
    "San José",
    "La Fortuna / Arenal",
    "For volcano and hot-spring stays; confirm whether your accommodation is in town or farther from the centre.",
    "Para visitas al volcán y aguas termales; confirma si el hospedaje está en el centro o fuera de él.",
    "Pour le volcan et les sources chaudes : précisez si l’hôtel est en ville ou en périphérie."
  ],
  [
    "san-jose-to-monteverde",
    "SAN_JOSE",
    "Monteverde",
    "San José",
    "Monteverde",
    "Mountain roads can affect arrival times; plan your onward activities with a buffer.",
    "Las vías de montaña pueden afectar la hora de llegada; deja margen para otras actividades.",
    "Les routes de montagne peuvent affecter l’arrivée : prévoyez une marge avant vos activités."
  ],
  [
    "san-jose-to-puerto-viejo",
    "SAN_JOSE",
    "Puerto Viejo / Cocles / Manzanillo",
    "San José",
    "Puerto Viejo",
    "Specify Puerto Viejo, Cocles or Manzanillo so we can confirm the correct drop-off.",
    "Especifica Puerto Viejo, Cocles o Manzanillo para confirmar el destino.",
    "Précisez Puerto Viejo, Cocles ou Manzanillo pour confirmer la destination."
  ],
  [
    "jaco-to-san-jose",
    "JACO",
    "Jacó - San José",
    "Jacó",
    "San José",
    "For airport departures, provide your flight time so we can check whether the schedule fits.",
    "Para salidas aéreas, indica la hora de vuelo para comprobar si el horario es adecuado.",
    "Pour un départ en avion, indiquez l’heure du vol afin de vérifier la correspondance."
  ],
  [
    "jaco-to-manuel-antonio",
    "JACO",
    "Jacó - Manuel Antonio",
    "Jacó",
    "Manuel Antonio",
    "For stays near Quepos and the national park; tell us the exact hotel location.",
    "Para hospedajes cerca de Quepos y el parque nacional; indica el hotel exacto.",
    "Pour les séjours près de Quepos et du parc national : indiquez l’hôtel exact."
  ],
  [
    "jaco-to-la-fortuna",
    "JACO",
    "Jacó - Arenal",
    "Jacó",
    "La Fortuna / Arenal",
    "For volcano and hot-spring stays; confirm whether your accommodation is in town or farther from the centre.",
    "Para visitas al volcán y aguas termales; confirma si el hospedaje está en el centro o fuera de él.",
    "Pour le volcan et les sources chaudes : précisez si l’hôtel est en ville ou en périphérie."
  ],
  [
    "jaco-to-monteverde",
    "JACO",
    "Jacó - Monteverde",
    "Jacó",
    "Monteverde",
    "Mountain roads can affect arrival times; plan your onward activities with a buffer.",
    "Las vías de montaña pueden afectar la hora de llegada; deja margen para otras actividades.",
    "Les routes de montagne peuvent affecter l’arrivée : prévoyez une marge avant vos activités."
  ],
  [
    "jaco-to-tamarindo",
    "JACO",
    "Jacó - Tamarindo",
    "Jacó",
    "Tamarindo",
    "For a move between beach destinations, confirm your arrival and hotel check-in plans.",
    "Para trasladarte entre playas, confirma la llegada y el horario de ingreso al hotel.",
    "Pour un trajet entre plages, confirmez l’arrivée et l’heure d’enregistrement à l’hôtel."
  ]
];
const notes=(en,es,fr)=>({en,es,fr});
export const transportLandings=[
 ...shared.map(([id,from,to,en,es,fr])=>({path:"/shuttle/"+id,kind:"shared",id,from,to,notes:notes(en,es,fr)})),
 ...privateRoutes.map(([id,base,service,from,to,en,es,fr])=>({path:"/private-transport/"+id,kind:"private",id,base,service,from,to,notes:notes(en,es,fr)}))
];
export const transportHub="/transport-routes";
export const aboutPath="/about";
export const getLanding=path=>transportLandings.find(x=>x.path===path);
export function catalogRoute(landing){
 return landing.kind==="shared"?shuttleRoutes.find(x=>x.id===landing.id):privateTransportRoutes.find(x=>x.base===landing.base&&x.lugar===landing.service);
}
export function landingTitle(landing,lang){
 const {from,to,kind}=landing;
 return ({en:kind==="shared"?`${from} to ${to} Shared Shuttle`:`${from} to ${to} Private Transfer`,es:kind==="shared"?`Shuttle compartido de ${from} a ${to}`:`Transporte privado de ${from} a ${to}`,fr:kind==="shared"?`Navette partagée de ${from} à ${to}`:`Transfert privé de ${from} à ${to}`})[lang];
}
export function landingDescription(landing,lang){
 return ({en:`Plan your ${landingTitle(landing,lang)} in Costa Rica. `,es:`Planea tu ${landingTitle(landing,lang).toLowerCase()} en Costa Rica. `,fr:`Planifiez votre ${landingTitle(landing,lang).toLowerCase()} au Costa Rica. `})[lang]+landing.notes[lang];
}
export const hubTitle={en:"Costa Rica Shuttle & Private Transfer Routes",es:"Rutas de shuttle y transporte privado en Costa Rica",fr:"Itinéraires de navettes et transferts privés au Costa Rica"};
export const aboutTitle={en:"About Alsama Tours Costa Rica",es:"Acerca de Alsama Tours Costa Rica",fr:"À propos d’Alsama Tours Costa Rica"};
export const hubDescription={en:"Compare transportation routes between San José, SJO airport, Jacó, La Fortuna, Monteverde and the Pacific and Caribbean coasts.",es:"Compara rutas de transporte entre San José, el aeropuerto SJO, Jacó, La Fortuna, Monteverde y las costas del Pacífico y Caribe.",fr:"Comparez les itinéraires entre San José, l’aéroport SJO, Jacó, La Fortuna, Monteverde et les côtes pacifique et caraïbe."};
export const aboutDescription={en:"Alsama Tours is a local Costa Rica travel agency coordinating tours, shared shuttles, private transfers, hotels and rental cars.",es:"Alsama Tours es una agencia de viajes local de Costa Rica que coordina tours, shuttles, transporte privado, hoteles y alquiler de autos.",fr:"Alsama Tours est une agence locale au Costa Rica qui coordonne excursions, navettes, transferts privés, hôtels et locations de voitures."};
