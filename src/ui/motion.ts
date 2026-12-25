/**
 * Movimento da interface: curvas e tempos de um lugar só. Quem desliga "Animações" nos Ajustes recebe tudo
 * parado. A preferência do sistema não decide sozinha: muita máquina com Windows vem com os efeitos desligados.
 */
export const still = () => document.documentElement.classList.contains('still');
export const setMotion = (on: boolean) => { document.documentElement.classList.toggle('still', !on); };
