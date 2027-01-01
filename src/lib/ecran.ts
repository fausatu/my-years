'use client';
import { createContext, useContext } from 'react';

/** Hauteur qui manque par rapport à la maquette (844), quand l'écran est plus court. Les écrans remontent leurs boutons d'autant. */
export const Manque = createContext(0);
export const useManque = () => useContext(Manque);
