import { statusPointers } from './status-pointers.js';
import { spaceWeather } from './space-weather.js';
import { foodDrink } from './food-drink.js';
import { officeDesk } from './office-desk.js';
import { natureAnimals } from './nature-animals.js';
import { facesCelebrate } from './faces-celebrate.js';
import { badgesStamps } from './badges-stamps.js';
export const stickerBatches = { statusPointers, spaceWeather, foodDrink, officeDesk, natureAnimals, facesCelebrate, badgesStamps };
export const stickers = { ...statusPointers, ...spaceWeather, ...foodDrink, ...officeDesk, ...natureAnimals, ...facesCelebrate, ...badgesStamps };
