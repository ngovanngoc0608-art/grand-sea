import titleBgUrl from '../assets/images/title_bg_1798780771129.jpg';
import fruitLightUrl from '../assets/images/fruit_light_1798780773168.jpg';
import fruitBuddhaUrl from '../assets/images/fruit_buddha_1798780774309.jpg';
import fruitKitsuneUrl from '../assets/images/fruit_kitsune_1798780770822.jpg';
import fruitDoughUrl from '../assets/images/fruit_dough_1798780773301.jpg';
import fruitDragonUrl from '../assets/images/fruit_dragon_1798780771573.jpg';

/**
 * Statically imported Vite assets so images are bundled straight into dist/assets/
 * and always resolve cleanly under any base path (e.g. GitHub Pages /grand-sea/).
 */
export const TITLE_BG_SRC = titleBgUrl;

export const FRUIT_IMAGE_SRC: Record<string, string> = {
  light: fruitLightUrl,
  buddha: fruitBuddhaUrl,
  kitsune: fruitKitsuneUrl,
  dough: fruitDoughUrl,
  dragon: fruitDragonUrl,
};
