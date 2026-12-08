import type { Letter } from '$lib/types';

export const FLOWER_LETTER: Letter = {
	id: 'special-flower-letter',
	date: '2026-09-21',
	title: '💛 PARA MI AMOR 💛',
	content: [
		{
			type: 'text',
			text: 'Apoco sí creías que dejaría pasar este día mi amor?'
		},
		{
			type: 'image',
			src: 'https://avatars.fastly.steamstatic.com/dccc6f514456e51a938bc9616586dde886277c69_full.jpg',
			alt: 'apoco si?',
			align: 'center'
		},
		{
			type: 'text',
			text: 'Sé lo mucho que te gustan los tulipanes y también lo mucho que querías que alguien te regalara tus flores amarillas, por eso no quería que este día pasara como si nada. \n\nY aunque esto no era mi plan original (problemitas con el plan original), no quería dejarte sin nada. Aunque fuese pequeño, lo quería hacer para ti, y aunque estamos en el hemisferio norte y para nosotros la primavera ya pasó, igual quería que supieras que me importas con este detalle para ti \n\nPensé en los tulipanes porque sé que te gustan, así que mezclé tus dos cosas preferidas :D y pues espero que te gusten mi amor'
		},
		{
			type: 'image',
			src: 'https://i.pinimg.com/originals/b9/24/a8/b924a80f127186af122ca4a3809784be.jpg',
			alt: 'tulipanes amarillos',
			align: 'center'
		},
		{
			type: 'text',
			text: 'Y quién sabe... quizás algún día tus flores virtuales se vuelvan reales :D'
		}
	]
};
