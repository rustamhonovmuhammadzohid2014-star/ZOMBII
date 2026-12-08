import cryoPortrait from '../assets/images/anime_cryo_skin_1796636052338.jpg';
import eclipsePortrait from '../assets/images/anime_eclipse_skin_1796636053514.jpg';
import hellfirePortrait from '../assets/images/anime_hellfire_skin_1796636052058.jpg';
import initiatePortrait from '../assets/images/anime_initiate_skin_1796636051643.jpg';
import seraphPortrait from '../assets/images/anime_seraph_skin_1796636053216.jpg';
import tempestPortrait from '../assets/images/anime_tempest_skin_1796636052720.jpg';
import type { SkinPortraitKey } from '../game/types';

export const SKIN_PORTRAITS: Record<SkinPortraitKey, string> = {
  initiate: initiatePortrait,
  hellfire: hellfirePortrait,
  cryo: cryoPortrait,
  tempest: tempestPortrait,
  seraph: seraphPortrait,
  eclipse: eclipsePortrait,
};
