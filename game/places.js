// Everywhere you can go. `in` is the room behind the door, if it has one.
import { HOLLOW } from './hollow/gate.js';
export const PLACES = [
  { id: 'home', name: 'Your flat', what: 'Nilgiri Residency', x: -7.2, z: 51 },
  { id: 'dhaba', name: 'Swad Dhaba', what: 'Sit down and eat', x: 7, z: 47.9 },
  { id: 'gym', name: 'Dum Fitness', what: 'Work out', x: 7.1, z: -71.5 },
  { id: 'chai', name: 'Raju\u2019s chai stall', what: 'Nilgiri Lane corner', x: 5.7, z: 36 },
  { id: 'work', name: 'Upar Co-work', what: 'Get work done', x: 7, z: -53 },
  { id: 'learn', name: 'Study hall', what: 'Study beside others, City Library', x: -77.8, z: 0 },
  { id: 'park', name: 'Neem Park', what: 'Rest and people', x: 60, z: 0 },
  { id: 'hub', name: 'The Square', what: 'Every street starts here', x: 3.2, z: 15.6 },
  ...(HOLLOW ? [{ id: 'hollow', name: 'The Hollow', what: 'Optional horror building', x: 7.1, z: -85 }] : []),
];
