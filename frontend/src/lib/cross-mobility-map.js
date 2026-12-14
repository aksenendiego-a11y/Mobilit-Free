// CrossFit movements → mobility regions and best mobility exercise: what a
// WOD asks of each joint, so the app can build a mobility plan specific to
// today's Cross workout (Gowod-style pre/post-WOD). The list covers the 126
// movements of the official CrossFit movements library
// (crossfit.com/crossfit-movements) — only the movement names (facts) are
// taken from it; no CrossFit videos, images, text or brand is copied —
// plus the generic forms the app already had (lunge, kettlebell swing /
// snatch, rope climb). The mapping is the project's own, written from the
// movements' biomechanics — no Gowod text, brand or content is copied.
// `regions` are mobility-region ids (lib/mobility-regions.js),
// most-demanded first. `keywords` are the words a typed movement matches
// on, in English and Portuguese, so free text resolves without an exact
// list pick. `best` names, per region, the single best retained
// mobility/stretching/yoga exercise for that movement — the planner puts
// that exercise first for the region, so a WOD's plan opens with the
// movement's most targeted mobility work.
import { REGION_IDS } from './mobility-regions.js'

export const BEST_BY_REGION = {
  quadril: '20174',
  lombar: '20090',
  escapular: '20204',
  ombro: '20040',
  punho: '20009',
  tornozelo: '20044',
  joelho: '20191',
  cotovelo: '20283',
  pescoco: '20164',
  toracica: '20248',
  panturrilha: '20089',
}

export const CROSS_MOVEMENTS = [
  { id: 'snatch', name: 'Snatch', pt: 'Snatch', keywords: ['snatch', 'arranque'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'clean', name: 'Clean', pt: 'Clean', keywords: ['clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'power-clean', name: 'Power clean', pt: 'Power clean', keywords: ['power clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'hang-clean', name: 'Hang clean', pt: 'Hang clean', keywords: ['hang clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'clean-jerk', name: 'Clean and jerk', pt: 'Clean and jerk', keywords: ['clean and jerk', 'clean & jerk', 'clean jerk', 'arremesso'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'jerk', name: 'Jerk', pt: 'Jerk', keywords: ['jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'overhead-squat', name: 'Overhead squat', pt: 'Overhead squat', keywords: ['overhead squat', 'ohs'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'front-squat', name: 'Front squat', pt: 'Front squat', keywords: ['front squat'], regions: ['quadril', 'tornozelo', 'lombar'], best: { quadril: '20008', tornozelo: '20044', lombar: '20090' } },
  { id: 'back-squat', name: 'Back squat', pt: 'Back squat', keywords: ['back squat', 'agachamento'], regions: ['quadril', 'lombar', 'tornozelo'], best: { quadril: '20008', lombar: '20090', tornozelo: '20044' } },
  { id: 'deadlift', name: 'Deadlift', pt: 'Deadlift', keywords: ['deadlift', 'levantamento terra'], regions: ['quadril', 'lombar', 'panturrilha'], best: { quadril: '20129', lombar: '20090', panturrilha: '20089' } },
  { id: 'sumo-deadlift', name: 'Sumo deadlift', pt: 'Sumo deadlift', keywords: ['sumo deadlift'], regions: ['quadril', 'lombar'], best: { quadril: '20129', lombar: '20090' } },
  { id: 'pull-up', name: 'Pull-up', pt: 'Pull-up', keywords: ['pull-up', 'pullup', 'pull up', 'barra fixa'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'chest-to-bar', name: 'Chest-to-bar pull-up', pt: 'Chest-to-bar', keywords: ['chest-to-bar', 'chest to bar', 'ctb'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'muscle-up', name: 'Muscle-up', pt: 'Muscle-up', keywords: ['muscle-up', 'muscle up', 'mu'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'handstand-push-up', name: 'Handstand push-up', pt: 'Handstand push-up', keywords: ['handstand push-up', 'hspu', 'parada de mão', 'handstand push-up variations', 'hspu variations'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'handstand-walk', name: 'Handstand walk', pt: 'Handstand walk', keywords: ['handstand walk'], regions: ['ombro', 'punho', 'escapular'], best: { ombro: '20040', punho: '20009', escapular: '20204' } },
  { id: 'burpee', name: 'Burpee', pt: 'Burpee', keywords: ['burpee'], regions: ['quadril', 'ombro', 'panturrilha'], best: { quadril: '20174', ombro: '20040', panturrilha: '20089' } },
  { id: 'box-jump', name: 'Box jump', pt: 'Box jump', keywords: ['box jump', 'salto na caixa'], regions: ['quadril', 'tornozelo', 'panturrilha', 'joelho'], best: { quadril: '20174', tornozelo: '20044', panturrilha: '20089', joelho: '20191' } },
  { id: 'row', name: 'Row', pt: 'Remo', keywords: ['row', 'remo', 'rowing'], regions: ['lombar', 'escapular', 'quadril', 'panturrilha'], best: { lombar: '20090', escapular: '20204', quadril: '20174', panturrilha: '20089' } },
  { id: 'wall-ball', name: 'Wall ball', pt: 'Wall ball', keywords: ['wall ball', 'wallball', 'wall-ball shot', 'wall ball shot'], regions: ['quadril', 'ombro', 'tornozelo'], best: { quadril: '20008', ombro: '20040', tornozelo: '20044' } },
  { id: 'thruster', name: 'Thruster', pt: 'Thruster', keywords: ['thruster'], regions: ['quadril', 'ombro', 'tornozelo'], best: { quadril: '20008', ombro: '20040', tornozelo: '20044' } },
  { id: 'kettlebell-swing', name: 'Kettlebell swing', pt: 'Kettlebell swing', keywords: ['kettlebell swing', 'kb swing', 'swing'], regions: ['quadril', 'lombar', 'ombro'], best: { quadril: '20129', lombar: '20090', ombro: '20040' } },
  { id: 'kettlebell-snatch', name: 'Kettlebell snatch', pt: 'Kettlebell snatch', keywords: ['kettlebell snatch', 'kb snatch'], regions: ['ombro', 'punho', 'quadril'], best: { ombro: '20040', punho: '20009', quadril: '20174' } },
  { id: 'toes-to-bar', name: 'Toes-to-bar', pt: 'Toes-to-bar', keywords: ['toes-to-bar', 'toes to bar', 'ttb'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'double-under', name: 'Double-under', pt: 'Double-under', keywords: ['double-under', 'double under', 'du', 'corda dupla'], regions: ['tornozelo', 'panturrilha', 'punho'], best: { tornozelo: '20044', panturrilha: '20089', punho: '20009' } },
  { id: 'running', name: 'Running', pt: 'Corrida', keywords: ['running', 'run', 'corrida'], regions: ['quadril', 'panturrilha', 'tornozelo', 'joelho'], best: { quadril: '20174', panturrilha: '20089', tornozelo: '20044', joelho: '20191' } },
  { id: 'push-up', name: 'Push-up', pt: 'Flexão', keywords: ['push-up', 'pushup', 'push up', 'flexão', 'flexao'], regions: ['ombro', 'toracica', 'punho'], best: { ombro: '20013', toracica: '20248', punho: '20009' } },
  { id: 'dip', name: 'Dip', pt: 'Dip', keywords: ['dip', 'mergulho'], regions: ['ombro', 'cotovelo', 'toracica'], best: { ombro: '20013', cotovelo: '20283', toracica: '20248' } },
  { id: 'lunge', name: 'Lunge', pt: 'Afundo', keywords: ['lunge', 'afundo', 'passada'], regions: ['quadril', 'joelho', 'tornozelo'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044' } },
  { id: 'abmat-sit-up', name: 'AbMat Sit-up', pt: 'AbMat Sit-up', keywords: ['abmat sit-up', 'abmat sit up', 'abmat'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'air-squat', name: 'Air Squat', pt: 'Air Squat', keywords: ['air squat'], regions: ['quadril', 'tornozelo', 'lombar'], best: { quadril: '20008', tornozelo: '20044', lombar: '20090' } },
  { id: 'back-scale', name: 'Back Scale', pt: 'Back Scale', keywords: ['back scale'], regions: ['quadril', 'lombar', 'panturrilha'], best: { quadril: '20129', lombar: '20090', panturrilha: '20089' } },
  { id: 'barbell-front-rack-lunge', name: 'Barbell Front-rack Lunge', pt: 'Barbell Front-rack Lunge', keywords: ['barbell front-rack lunge', 'barbell front rack lunge', 'front-rack lunge', 'front rack lunge'], regions: ['quadril', 'joelho', 'tornozelo'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044' } },
  { id: 'bench-press', name: 'Bench Press', pt: 'Supino', keywords: ['bench press', 'supino'], regions: ['ombro', 'cotovelo', 'toracica'], best: { ombro: '20013', cotovelo: '20283', toracica: '20248' } },
  { id: 'box-step-up', name: 'Box Step-up', pt: 'Box Step-up', keywords: ['box step-up', 'box step up', 'subida na caixa'], regions: ['quadril', 'joelho', 'tornozelo'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044' } },
  { id: 'burpee-box-jump-over', name: 'Burpee Box Jump-over', pt: 'Burpee Box Jump-over', keywords: ['burpee box jump-over', 'burpee box jump over', 'burpee box jump', 'salto na caixa com burpee'], regions: ['quadril', 'tornozelo', 'panturrilha', 'joelho'], best: { quadril: '20174', tornozelo: '20044', panturrilha: '20089', joelho: '20191' } },
  { id: 'butterfly-pull-up', name: 'Butterfly Pull-up', pt: 'Butterfly Pull-up', keywords: ['butterfly pull-up', 'butterfly pull up'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'chest-to-wall-handstand-push-up', name: 'Chest-to-wall Handstand Push-up', pt: 'Chest-to-wall Handstand Push-up', keywords: ['chest-to-wall handstand push-up', 'chest to wall handstand push-up', 'chest to wall hspu'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'clean-and-push-jerk', name: 'Clean and Push Jerk', pt: 'Clean and Push Jerk', keywords: ['clean and push jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'dumbbell-clean', name: 'Dumbbell Clean', pt: 'Dumbbell Clean', keywords: ['dumbbell clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'dumbbell-deadlift', name: 'Dumbbell Deadlift', pt: 'Dumbbell Deadlift', keywords: ['dumbbell deadlift'], regions: ['quadril', 'lombar', 'panturrilha'], best: { quadril: '20129', lombar: '20090', panturrilha: '20089' } },
  { id: 'dumbbell-farmers-carry', name: 'Dumbbell Farmers Carry', pt: 'Dumbbell Farmers Carry', keywords: ['dumbbell farmers carry', 'farmers carry', 'caminhada do fazendeiro'], regions: ['escapular', 'ombro', 'punho', 'lombar'], best: { escapular: '20204', ombro: '20040', punho: '20009', lombar: '20090' } },
  { id: 'dumbbell-front-rack-lunge', name: 'Dumbbell Front-rack Lunge', pt: 'Dumbbell Front-rack Lunge', keywords: ['dumbbell front-rack lunge', 'dumbbell front rack lunge'], regions: ['quadril', 'joelho', 'tornozelo'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044' } },
  { id: 'dumbbell-front-squat', name: 'Dumbbell Front Squat', pt: 'Dumbbell Front Squat', keywords: ['dumbbell front squat'], regions: ['quadril', 'tornozelo', 'lombar'], best: { quadril: '20008', tornozelo: '20044', lombar: '20090' } },
  { id: 'dumbbell-hang-clean', name: 'Dumbbell Hang Clean', pt: 'Dumbbell Hang Clean', keywords: ['dumbbell hang clean'], regions: ['quadril', 'punho', 'ombro'], best: { quadril: '20174', punho: '20009', ombro: '20040' } },
  { id: 'dumbbell-hang-power-clean', name: 'Dumbbell Hang Power Clean', pt: 'Dumbbell Hang Power Clean', keywords: ['dumbbell hang power clean'], regions: ['quadril', 'punho', 'ombro'], best: { quadril: '20174', punho: '20009', ombro: '20040' } },
  { id: 'dumbbell-overhead-squat', name: 'Dumbbell Overhead Squat', pt: 'Dumbbell Overhead Squat', keywords: ['dumbbell overhead squat'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'dumbbell-overhead-walking-lunge', name: 'Dumbbell Overhead Walking Lunge', pt: 'Dumbbell Overhead Walking Lunge', keywords: ['dumbbell overhead walking lunge'], regions: ['quadril', 'joelho', 'tornozelo', 'ombro'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044', ombro: '20040' } },
  { id: 'dumbbell-power-clean', name: 'Dumbbell Power Clean', pt: 'Dumbbell Power Clean', keywords: ['dumbbell power clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'dumbbell-power-snatch', name: 'Dumbbell Power Snatch', pt: 'Dumbbell Power Snatch', keywords: ['dumbbell power snatch'], regions: ['ombro', 'punho', 'quadril', 'tornozelo'], best: { ombro: '20040', punho: '20009', quadril: '20174', tornozelo: '20044' } },
  { id: 'dumbbell-push-jerk', name: 'Dumbbell Push Jerk', pt: 'Dumbbell Push Jerk', keywords: ['dumbbell push jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'dumbbell-push-press', name: 'Dumbbell Push Press', pt: 'Dumbbell Push Press', keywords: ['dumbbell push press'], regions: ['ombro', 'toracica', 'punho'], best: { ombro: '20040', toracica: '20248', punho: '20009' } },
  { id: 'dumbbell-squat-snatch', name: 'Dumbbell Squat Snatch', pt: 'Dumbbell Squat Snatch', keywords: ['dumbbell squat snatch'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'dumbbell-thruster', name: 'Dumbbell Thruster', pt: 'Dumbbell Thruster', keywords: ['dumbbell thruster'], regions: ['quadril', 'ombro', 'tornozelo'], best: { quadril: '20008', ombro: '20040', tornozelo: '20044' } },
  { id: 'dumbbell-turkish-get-up', name: 'Dumbbell Turkish Get-up', pt: 'Levantamento turco', keywords: ['dumbbell turkish get-up', 'turkish get-up', 'turkish get up', 'tgu', 'levantamento turco'], regions: ['ombro', 'quadril', 'toracica', 'punho'], best: { ombro: '20040', quadril: '20174', toracica: '20248', punho: '20009' } },
  { id: 'freestanding-handstand-push-up', name: 'Freestanding Handstand Push-up', pt: 'Freestanding Handstand Push-up', keywords: ['freestanding handstand push-up', 'freestanding hspu'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'front-scale', name: 'Front Scale', pt: 'Front Scale', keywords: ['front scale'], regions: ['quadril', 'lombar', 'panturrilha'], best: { quadril: '20129', lombar: '20090', panturrilha: '20089' } },
  { id: 'ghd-back-extension', name: 'GHD Back Extension', pt: 'GHD Back Extension', keywords: ['ghd back extension'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20129' } },
  { id: 'ghd-hip-back-extension', name: 'GHD Hip and Back Extension', pt: 'GHD Hip and Back Extension', keywords: ['ghd hip and back extension'], regions: ['quadril', 'lombar'], best: { quadril: '20129', lombar: '20090' } },
  { id: 'ghd-hip-extension', name: 'GHD Hip Extension', pt: 'GHD Hip Extension', keywords: ['ghd hip extension'], regions: ['quadril', 'lombar'], best: { quadril: '20129', lombar: '20090' } },
  { id: 'ghd-sit-up', name: 'GHD Sit-up', pt: 'Abdominal no GHD', keywords: ['ghd sit-up', 'ghd sit up', 'abdominal no ghd'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'good-morning', name: 'Good Morning', pt: 'Good Morning', keywords: ['good morning'], regions: ['quadril', 'lombar'], best: { quadril: '20129', lombar: '20090' } },
  { id: 'handstand', name: 'Handstand', pt: 'Handstand', keywords: ['handstand'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'handstand-pirouette', name: 'Handstand Pirouette', pt: 'Handstand Pirouette', keywords: ['handstand pirouette', 'pirouette'], regions: ['ombro', 'punho', 'escapular'], best: { ombro: '20040', punho: '20009', escapular: '20204' } },
  { id: 'hang-clean-push-jerk', name: 'Hang Clean and Push Jerk', pt: 'Hang Clean and Push Jerk', keywords: ['hang clean and push jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'hanging-l-sit', name: 'Hanging L-sit', pt: 'Hanging L-sit', keywords: ['hanging l-sit', 'hanging l sit'], regions: ['lombar', 'quadril', 'ombro'], best: { lombar: '20090', quadril: '20174', ombro: '20040' } },
  { id: 'hang-power-clean', name: 'Hang Power Clean', pt: 'Hang Power Clean', keywords: ['hang power clean'], regions: ['quadril', 'punho', 'ombro'], best: { quadril: '20174', punho: '20009', ombro: '20040' } },
  { id: 'hang-power-snatch', name: 'Hang Power Snatch', pt: 'Hang Power Snatch', keywords: ['hang power snatch'], regions: ['ombro', 'punho', 'quadril', 'tornozelo'], best: { ombro: '20040', punho: '20009', quadril: '20174', tornozelo: '20044' } },
  { id: 'hang-snatch', name: 'Hang Snatch', pt: 'Hang Snatch', keywords: ['hang snatch'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'inverted-burpee', name: 'Inverted Burpee', pt: 'Inverted Burpee', keywords: ['inverted burpee', 'forward roll from support', 'forward roll'], regions: ['quadril', 'ombro', 'toracica'], best: { quadril: '20174', ombro: '20040', toracica: '20248' } },
  { id: 'kipping-bar-muscle-up', name: 'Kipping Bar Muscle-up', pt: 'Kipping Bar Muscle-up', keywords: ['kipping bar muscle-up', 'kipping bar muscle up'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'kipping-chest-to-bar', name: 'Kipping Chest-to-bar Pull-up', pt: 'Kipping Chest-to-bar Pull-up', keywords: ['kipping chest-to-bar pull-up', 'kipping chest to bar pull up', 'kipping chest-to-bar', 'kipping chest to bar'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'kipping-deficit-handstand-push-up', name: 'Kipping Deficit Handstand Push-up', pt: 'Kipping Deficit Handstand Push-up', keywords: ['kipping deficit handstand push-up', 'deficit handstand push-up', 'deficit hspu'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'kipping-handstand-push-up', name: 'Kipping Handstand Push-up', pt: 'Kipping Handstand Push-up', keywords: ['kipping handstand push-up', 'kipping hspu'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'kipping-muscle-up', name: 'Kipping Muscle-up', pt: 'Kipping Muscle-up', keywords: ['kipping muscle-up', 'kipping muscle up'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'kipping-pull-up', name: 'Kipping Pull-up', pt: 'Kipping Pull-up', keywords: ['kipping pull-up', 'kipping pull up', 'glide kip'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'kipping-toes-to-bar', name: 'Kipping Toes-to-bar', pt: 'Kipping Toes-to-bar', keywords: ['kipping toes-to-bar', 'kipping toes to bar'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'legless-rope-climb', name: 'Legless Rope Climb', pt: 'Legless Rope Climb', keywords: ['legless rope climb', 'subida na corda sem pernas'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'l-pull-up', name: 'L Pull-up', pt: 'L Pull-up', keywords: ['l pull-up', 'l pull up'], regions: ['ombro', 'escapular', 'lombar', 'quadril'], best: { ombro: '20040', escapular: '20204', lombar: '20090', quadril: '20174' } },
  { id: 'l-sit', name: 'L-sit', pt: 'L-sit', keywords: ['l-sit', 'l sit'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'l-sit-rings', name: 'L-sit on Rings', pt: 'L-sit on Rings', keywords: ['l-sit on rings', 'l sit on rings'], regions: ['lombar', 'quadril', 'ombro'], best: { lombar: '20090', quadril: '20174', ombro: '20040' } },
  { id: 'l-sit-rope-climb', name: 'L-sit Rope Climb', pt: 'L-sit Rope Climb', keywords: ['l-sit rope climb', 'l sit rope climb'], regions: ['ombro', 'escapular', 'punho', 'lombar'], best: { ombro: '20040', escapular: '20204', punho: '20009', lombar: '20090' } },
  { id: 'l-sit-shoulder-stand', name: 'L-sit to Shoulder Stand', pt: 'L-sit to Shoulder Stand', keywords: ['l-sit to shoulder stand', 'l sit to shoulder stand', 'shoulder stand'], regions: ['ombro', 'lombar', 'quadril'], best: { ombro: '20040', lombar: '20090', quadril: '20174' } },
  { id: 'medicine-ball-clean', name: 'Medicine-ball Clean', pt: 'Medicine-ball Clean', keywords: ['medicine-ball clean', 'medicine ball clean', 'med ball clean'], regions: ['quadril', 'punho', 'ombro', 'lombar'], best: { quadril: '20174', punho: '20009', ombro: '20040', lombar: '20090' } },
  { id: 'modified-rope-climb', name: 'Modified Rope Climb', pt: 'Modified Rope Climb', keywords: ['modified rope climb', 'subida na corda modificada'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'muscle-snatch', name: 'Muscle Snatch', pt: 'Muscle Snatch', keywords: ['muscle snatch'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'power-clean-split-jerk', name: 'Power Clean and Split Jerk', pt: 'Power Clean and Split Jerk', keywords: ['power clean and split jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'power-snatch', name: 'Power Snatch', pt: 'Power Snatch', keywords: ['power snatch'], regions: ['ombro', 'punho', 'tornozelo', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', tornozelo: '20044', quadril: '20174', toracica: '20248' } },
  { id: 'pull-over', name: 'Pull-over', pt: 'Pull-over', keywords: ['pull-over', 'pull over'], regions: ['ombro', 'toracica', 'lombar'], best: { ombro: '20040', toracica: '20248', lombar: '20090' } },
  { id: 'push-jerk', name: 'Push Jerk', pt: 'Push Jerk', keywords: ['push jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'push-press', name: 'Push Press', pt: 'Push Press', keywords: ['push press'], regions: ['ombro', 'toracica', 'punho'], best: { ombro: '20040', toracica: '20248', punho: '20009' } },
  { id: 'ring-dip', name: 'Ring Dip', pt: 'Ring Dip', keywords: ['ring dip'], regions: ['ombro', 'cotovelo', 'toracica'], best: { ombro: '20013', cotovelo: '20283', toracica: '20248' } },
  { id: 'ring-push-up', name: 'Ring Push-up', pt: 'Ring Push-up', keywords: ['ring push-up', 'ring push up'], regions: ['ombro', 'toracica', 'punho'], best: { ombro: '20013', toracica: '20248', punho: '20009' } },
  { id: 'ring-row', name: 'Ring Row', pt: 'Ring Row', keywords: ['ring row'], regions: ['lombar', 'escapular', 'ombro'], best: { lombar: '20090', escapular: '20204', ombro: '20040' } },
  { id: 'rope-climb-basket', name: 'Rope Climb (Basket)', pt: 'Rope Climb (Basket)', keywords: ['rope climb (basket)', 'rope climb basket'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'rope-climb-wrapping', name: 'Rope Climb (Wrapping)', pt: 'Rope Climb (Wrapping)', keywords: ['rope climb (wrapping)', 'rope climb wrapping'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'rope-climb', name: 'Rope Climb', pt: 'Rope Climb', keywords: ['rope climb', 'subida na corda'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'shoot-through', name: 'Shoot-through', pt: 'Shoot-through', keywords: ['shoot-through', 'shoot through'], regions: ['quadril', 'ombro', 'punho'], best: { quadril: '20174', ombro: '20040', punho: '20009' } },
  { id: 'shoulder-press', name: 'Shoulder Press', pt: 'Desenvolvimento', keywords: ['shoulder press', 'desenvolvimento'], regions: ['ombro', 'toracica'], best: { ombro: '20040', toracica: '20248' } },
  { id: 'pistol', name: 'Single-leg Squat (Pistol)', pt: 'Agachamento unilateral', keywords: ['single-leg squat', 'single leg squat', 'pistol', 'pistola', 'agachamento unilateral'], regions: ['quadril', 'tornozelo', 'joelho'], best: { quadril: '20008', tornozelo: '20044', joelho: '20191' } },
  { id: 'single-under', name: 'Single-under', pt: 'Single-under', keywords: ['single-under', 'single under'], regions: ['tornozelo', 'panturrilha', 'punho'], best: { tornozelo: '20044', panturrilha: '20089', punho: '20009' } },
  { id: 'skin-the-cat', name: 'Skin the Cat', pt: 'Skin the Cat', keywords: ['skin the cat', 'swing to backward roll to support', 'swing to backward roll'], regions: ['ombro', 'escapular', 'toracica'], best: { ombro: '20040', escapular: '20204', toracica: '20248' } },
  { id: 'slam-ball', name: 'Slam Ball', pt: 'Slam Ball', keywords: ['slam ball'], regions: ['quadril', 'lombar', 'ombro'], best: { quadril: '20129', lombar: '20090', ombro: '20040' } },
  { id: 'snatch-balance', name: 'Snatch Balance', pt: 'Snatch Balance', keywords: ['snatch balance'], regions: ['ombro', 'quadril', 'tornozelo', 'toracica'], best: { ombro: '20040', quadril: '20174', tornozelo: '20044', toracica: '20248' } },
  { id: 'sots-press', name: 'Sots Press', pt: 'Sots Press', keywords: ['sots press'], regions: ['ombro', 'quadril', 'tornozelo', 'toracica'], best: { ombro: '20040', quadril: '20174', tornozelo: '20044', toracica: '20248' } },
  { id: 'split-clean', name: 'Split Clean', pt: 'Split Clean', keywords: ['split clean'], regions: ['quadril', 'punho', 'ombro'], best: { quadril: '20174', punho: '20009', ombro: '20040' } },
  { id: 'split-jerk', name: 'Split Jerk', pt: 'Split Jerk', keywords: ['split jerk'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'split-snatch', name: 'Split Snatch', pt: 'Split Snatch', keywords: ['split snatch'], regions: ['ombro', 'punho', 'quadril', 'tornozelo'], best: { ombro: '20040', punho: '20009', quadril: '20174', tornozelo: '20044' } },
  { id: 'straddle-press-handstand', name: 'Straddle Press to Handstand', pt: 'Straddle Press to Handstand', keywords: ['straddle press to handstand', 'straddle press'], regions: ['ombro', 'punho', 'quadril', 'toracica'], best: { ombro: '20040', punho: '20009', quadril: '20174', toracica: '20248' } },
  { id: 'strict-bar-muscle-up', name: 'Strict Bar Muscle-up', pt: 'Strict Bar Muscle-up', keywords: ['strict bar muscle-up', 'strict bar muscle up'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'strict-chest-to-bar', name: 'Strict Chest-to-bar Pull-up', pt: 'Strict Chest-to-bar Pull-up', keywords: ['strict chest-to-bar pull-up', 'strict chest to bar pull up', 'strict chest-to-bar', 'strict chest to bar'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'strict-handstand-push-up', name: 'Strict Handstand Push-up', pt: 'Strict Handstand Push-up', keywords: ['strict handstand push-up', 'strict hspu'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'strict-knees-to-elbows', name: 'Strict Knees-to-elbows', pt: 'Strict Knees-to-elbows', keywords: ['strict knees-to-elbows', 'strict knees to elbows'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'strict-muscle-up', name: 'Strict Muscle-up', pt: 'Strict Muscle-up', keywords: ['strict muscle-up', 'strict muscle up'], regions: ['ombro', 'escapular', 'punho', 'cotovelo'], best: { ombro: '20040', escapular: '20204', punho: '20009', cotovelo: '20283' } },
  { id: 'strict-pull-up', name: 'Strict Pull-up', pt: 'Strict Pull-up', keywords: ['strict pull-up', 'strict pull up'], regions: ['ombro', 'escapular', 'punho'], best: { ombro: '20040', escapular: '20204', punho: '20009' } },
  { id: 'strict-toes-to-bar', name: 'Strict Toes-to-bar', pt: 'Strict Toes-to-bar', keywords: ['strict toes-to-bar', 'strict toes to bar'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'strict-toes-to-rings', name: 'Strict Toes-to-rings', pt: 'Strict Toes-to-rings', keywords: ['strict toes-to-rings', 'strict toes to rings'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
  { id: 'sumo-deadlift-high-pull', name: 'Sumo Deadlift High Pull', pt: 'Sumo Deadlift High Pull', keywords: ['sumo deadlift high pull', 'puxada sumô', 'puxada sumo'], regions: ['quadril', 'lombar', 'ombro', 'punho'], best: { quadril: '20129', lombar: '20090', ombro: '20040', punho: '20009' } },
  { id: 'walking-lunge', name: 'Walking Lunge', pt: 'Walking Lunge', keywords: ['walking lunge'], regions: ['quadril', 'joelho', 'tornozelo'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044' } },
  { id: 'wall-walk', name: 'Wall Walk', pt: 'Caminhada na parede', keywords: ['wall walk', 'caminhada na parede'], regions: ['ombro', 'escapular', 'punho', 'toracica'], best: { ombro: '20040', escapular: '20204', punho: '20009', toracica: '20248' } },
  { id: 'windshield-wiper', name: 'Windshield Wiper', pt: 'Windshield Wiper', keywords: ['windshield wiper'], regions: ['lombar', 'quadril', 'toracica'], best: { lombar: '20090', quadril: '20174', toracica: '20248' } },
  { id: 'zercher-squat', name: 'Zercher Squat', pt: 'Zercher Squat', keywords: ['zercher squat'], regions: ['quadril', 'tornozelo', 'lombar'], best: { quadril: '20008', tornozelo: '20044', lombar: '20090' } },
  { id: 'bike', name: 'Bike', pt: 'Bicicleta', keywords: ['bike', 'bicicleta', 'pedalar'], regions: ['quadril', 'joelho', 'panturrilha'], best: { quadril: '20174', joelho: '20191', panturrilha: '20089' } },
  { id: 'swim', name: 'Swim', pt: 'Natação', keywords: ['swim', 'swimming', 'natação', 'nadar'], regions: ['ombro', 'toracica', 'lombar'], best: { ombro: '20040', toracica: '20248', lombar: '20090' } },
  { id: 'skierg', name: 'SkiErg', pt: 'SkiErg', keywords: ['skierg', 'ski erg'], regions: ['lombar', 'escapular', 'quadril', 'panturrilha'], best: { lombar: '20090', escapular: '20204', quadril: '20174', panturrilha: '20089' } },
  { id: 'assault-bike', name: 'Assault Bike', pt: 'Assault Bike', keywords: ['assault bike'], regions: ['quadril', 'joelho', 'panturrilha', 'ombro'], best: { quadril: '20174', joelho: '20191', panturrilha: '20089', ombro: '20040' } },
  { id: 'devil-press', name: 'Devil Press', pt: 'Devil Press', keywords: ['devil press', 'dumbbell devil press'], regions: ['quadril', 'ombro', 'lombar', 'panturrilha'], best: { quadril: '20174', ombro: '20040', lombar: '20090', panturrilha: '20089' } },
  { id: 'man-maker', name: 'Man Maker', pt: 'Man Maker', keywords: ['man maker', 'dumbbell man maker'], regions: ['quadril', 'ombro', 'punho', 'toracica'], best: { quadril: '20174', ombro: '20040', punho: '20009', toracica: '20248' } },
  { id: 'dumbbell-ground-to-overhead', name: 'Dumbbell Ground to Overhead', pt: 'Dumbbell Ground to Overhead', keywords: ['dumbbell ground to overhead', 'ground to overhead', 'gto'], regions: ['quadril', 'ombro', 'lombar', 'toracica'], best: { quadril: '20174', ombro: '20040', lombar: '20090', toracica: '20248' } },
  { id: 'dumbbell-box-step-over', name: 'Dumbbell Box Step-over', pt: 'Dumbbell Box Step-over', keywords: ['dumbbell box step-over', 'dumbbell box step over', 'box step-over'], regions: ['quadril', 'joelho', 'tornozelo', 'ombro'], best: { quadril: '20123', joelho: '20191', tornozelo: '20044', ombro: '20040' } },
  { id: 'knees-to-elbows', name: 'Knees-to-elbows', pt: 'Joelhos aos cotovelos', keywords: ['knees-to-elbows', 'knees to elbows', 'joelhos aos cotovelos'], regions: ['lombar', 'quadril'], best: { lombar: '20090', quadril: '20174' } },
]

// Equipment bucket for the builder filter. Dumbbell movements include the
// named dumbbell staples (Devil Press, Man Maker) so the count is 20.
export function movementEquipment(m) {
  const n = (m?.name || '').toLowerCase()
  if (/dumbbell|devil press|man maker/.test(n)) return 'dumbbells'
  if (/kettlebell/.test(n)) return 'kettlebell'
  if (/running|row|bike|swim|skierg|double-under|single-under/.test(n)) return 'cardio'
  if (/snatch|clean|jerk|deadlift|squat|thruster|press|barbell|sumo|zercher|good morning|sots|medicine|slam|wall ball/.test(n)) return 'barbell'
  if (/pull-up|muscle-up|handstand|dip|push-up|rope|l-sit|skin|shoot|scale|pistol|toes|knees|ring|glide|roll|burpee|box|sit-up|lunge|windshield/.test(n)) return 'gymnastics'
  return 'other'
}
export const EQUIPMENT_FILTERS = ['all', 'dumbbells', 'barbell', 'kettlebell', 'gymnastics', 'cardio', 'other']

export function crossMovementById(id) {
  return CROSS_MOVEMENTS.find(m => m.id === id) || null
}

// The display label for a Cross movement in the current language.
export function crossMovementLabel(movement, lang) {
  if (!movement) return ''
  return String(lang || '').startsWith('pt') ? movement.pt : movement.name
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

// Resolve typed or picked text to a Cross movement: exact id, then a keyword
// hit (longest keyword first, so "power clean" beats "clean"), else null.
// `input` may be an id, a name, or free text ("snatches 5x3", "arranque").
// A movement whose regions are not all known regions is a data bug, not a
// user error, so the map is validated by test, not at runtime.
export function resolveCrossMovement(input) {
  const text = norm(input).replace(/\bdumbell\b/g, 'dumbbell').replace(/\bhalteres\b/g, 'dumbbell').replace(/\bhaltere\b/g, 'dumbbell')
  if (!text) return null
  const byId = CROSS_MOVEMENTS.find(m => m.id === text)
  if (byId) return byId
  let best = null
  for (const m of CROSS_MOVEMENTS) {
    for (const kw of m.keywords) {
      const k = norm(kw)
      if (text === k || (k.length > 3 && text.includes(k))) {
        if (!best || k.length > best.len) best = { movement: m, len: k.length }
      }
    }
  }
  return best ? best.movement : null
}

// Resolve a list of picked ids and/or typed lines. `resolved` keeps the
// pick order; `unresolved` lists the lines no movement matched, so the UI
// can say so instead of silently dropping them.
export function resolveCrossMovements(inputs) {
  const resolved = []
  const unresolved = []
  for (const input of inputs || []) {
    const m = typeof input === 'string' && input.includes(' ') ? resolveCrossMovement(input) : (crossMovementById(input) || resolveCrossMovement(input))
    if (m && !resolved.some(r => r.id === m.id)) resolved.push(m)
    else if (!m && String(input || '').trim()) unresolved.push(String(input).trim())
  }
  return { resolved, unresolved }
}

// The regions a set of movements demands, most-demanded first (ties keep
// first-appearance order), so the plan spends its time where the WOD asks
// most. Every id returned is a known mobility region.
export function regionsForMovements(movements) {
  const counts = new Map()
  const order = []
  for (const m of movements || []) {
    for (const r of m.regions || []) {
      if (!REGION_IDS.includes(r)) continue
      if (!counts.has(r)) { counts.set(r, 0); order.push(r) }
      counts.set(r, counts.get(r) + 1)
    }
  }
  return order.sort((a, b) => counts.get(b) - counts.get(a))
}

// The best retained mobility exercise for a movement: the recommended
// exercise for its most-demanded region. `best` covers every region the
// movement lists, so the planner can also ask per region.
export function bestExerciseForMovement(movement) {
  if (!movement || !movement.regions?.length) return null
  const region = movement.regions[0]
  const id = movement.best?.[region] || BEST_BY_REGION[region]
  return id ? { region, exerciseId: id } : null
}

// The recommended exercise per region for a set of movements: the
// movement that ranks a region highest (earliest in its own `regions`
// list — the region the movement demands most) supplies the exercise;
// ties keep pick order. So the plan's first pick per region is the most
// targeted one for the WOD. Regions come back in demand order
// (see regionsForMovements).
export function bestExercisesForMovements(movements) {
  const out = {}
  const rank = {}
  for (const m of movements || []) {
    for (let i = 0; i < (m.regions || []).length; i++) {
      const region = m.regions[i]
      if (!(region in out) || i < rank[region]) {
        out[region] = m.best?.[region] || BEST_BY_REGION[region]
        rank[region] = i
      }
    }
  }
  return out
}
