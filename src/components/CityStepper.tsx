import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CityStepperProps {
  /** The city on screen, when it has something on it; none while the map is seen from afar */
  city: { name: string; line: string } | null;
  /** What it says while there is no city */
  idle: string;
  onStep: (by: 1 | -1) => void;
  /** With the card of a pin open, it steps over it where the two would meet */
  raised: boolean;
}

/** The same glass as the dock, over it: from one city with artists (or events) to the next, without looking for them on the map. */
export const CityStepper: React.FC<CityStepperProps> = ({ city, idle, onStep, raised }) => (
  <div role="group" aria-label="Cidades" className={`city-stepper ${raised ? 'is-raised' : ''}`}>
    <button onClick={() => onStep(-1)} aria-label="Cidade anterior">
      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
    </button>
    <p aria-live="polite">
      <span key={city?.name ?? ''} className="city-name">
        <b>{city?.name ?? 'Cidades'}</b>
        <small>{city?.line ?? idle}</small>
      </span>
    </p>
    <button onClick={() => onStep(1)} aria-label="Próxima cidade">
      <ChevronRight className="w-5 h-5" aria-hidden="true" />
    </button>
  </div>
);
