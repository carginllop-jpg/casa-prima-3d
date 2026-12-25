import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useStore } from '../state/store';

/**
 * Posprocesado (solo en calidad media y alta):
 *  - Oclusión ambiental (N8AO): asienta muebles y rincones.
 *  - Bloom suave: resplandor de lámparas y de las manchas de sol del atardecer.
 *  - Viñeteado ligero, de tono fotográfico.
 *  - Tone mapping neutro, que respeta los colores de los acabados.
 */
export function Effects() {
  const tier = useStore((s) => s.tier);
  if (tier === 'low') return null;
  const high = tier === 'high';
  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      <N8AO aoRadius={0.55} distanceFalloff={0.5} intensity={high ? 2.4 : 2} color="#2a2018" quality={high ? 'medium' : 'performance'} halfRes={!high} />
      <Bloom intensity={0.32} luminanceThreshold={1.05} luminanceSmoothing={0.25} mipmapBlur />
      <Vignette offset={0.32} darkness={0.38} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}
