import { ESSAI } from './config';
import { depotBase } from './depot-base';
import { depotEssai } from './depot-essai';
import type { Depot } from './types';

export const depot: Depot = ESSAI ? depotEssai : depotBase;
