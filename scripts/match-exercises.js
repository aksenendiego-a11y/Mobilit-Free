const fs = require('fs');
const path = require('path');

const OPEN_GYM_EXERCISES_DIR = 'C:/Users/REV-RESERVA-02/Área de Trabalho/openGym/catalogue/exercises';
const OPEN_GYM_CLIPS_DIR = 'C:/Users/REV-RESERVA-02/Área de Trabalho/openGym/catalogue/media/clip';
const MOBILITY_FREE_SEEDS = 'C:/Users/REV-RESERVA-02/Área de Trabalho/gowod/mobsfree/lib/seeds.ts';
const OUTPUT_CLIPS_DIR = 'C:/Users/REV-RESERVA-02/Área de Trabalho/gowod/mobsfree/assets/videos';
const OUTPUT_MAPPING_FILE = 'C:/Users/REV-RESERVA-02/Área de Trabalho/gowod/mobsfree/scripts/exercise-mapping.json';

function normalizeName(name) {
  if (!name) return '';
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function loadOpenGymExercises() {
  const exercises = {};
  const files = fs.readdirSync(OPEN_GYM_EXERCISES_DIR);
  for (const file of files) {
    if (file.endsWith('.json')) {
      const content = fs.readFileSync(path.join(OPEN_GYM_EXERCISES_DIR, file), 'utf-8');
      try {
        const exercise = JSON.parse(content);
        if (exercise && exercise.name) {
          const normalizedName = normalizeName(exercise.name);
          exercises[normalizedName] = {
            id: exercise.id,
            name: exercise.name,
            videoFile: exercise.id + '.mp4'
          };
        }
      } catch (e) {
        console.error('Error parsing ' + file + ': ' + e.message);
      }
    }
  }
  return exercises;
}

function loadMobilityFreeExercises() {
  const content = fs.readFileSync(MOBILITY_FREE_SEEDS, 'utf-8');
  const exercises = [];
  const exerciseRegex = /\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',/g;
  let match;
  while ((match = exerciseRegex.exec(content)) !== null) {
    exercises.push({
      id: match[1],
      name: match[2],
      normalizedName: normalizeName(match[2])
    });
  }
  return exercises;
}

function normalizeName(name) {
  if (!name) return '';
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

console.log('Loading openGym exercises...');
const openGymExercises = loadOpenGymExercises();
console.log('Loaded ' + Object.keys(openGymExercises).length + ' openGym exercises');

console.log('Loading Mobility Free exercises...');
const mobilityFreeExercises = loadMobilityFreeExercises();
console.log('Loaded ' + mobilityFreeExercises.length + ' Mobility Free exercises');

if (!fs.existsSync(OUTPUT_CLIPS_DIR)) {
  fs.mkdirSync(OUTPUT_CLIPS_DIR, { recursive: true });
}

const mapping = [];
let matched = 0;
let notMatched = 0;

console.log('\nMatching exercises...');
for (const mfExercise of mobilityFreeExercises) {
  const normalizedName = mfExercise.normalizedName;

  if (openGymExercises[normalizedName]) {
    const ogExercise = openGymExercises[normalizedName];
    const srcPath = path.join(OPEN_GYM_CLIPS_DIR, ogExercise.videoFile);
    const destPath = path.join(OUTPUT_CLIPS_DIR, mfExercise.id + '.mp4');

    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, destPath);
      mapping.push({
        mobilityFreeId: mfExercise.id,
        mobilityFreeName: mfExercise.name,
        openGymId: ogExercise.id,
        openGymName: ogExercise.name,
        videoFile: mfExercise.id + '.mp4',
        matched: true
      });
      matched++;
      console.log('Matched: ' + mfExercise.name + ' -> ' + ogExercise.name + ' (' + ogExercise.videoFile + ')');
    } else {
      console.log('Video not found: ' + ogExercise.videoFile + ' for ' + mfExercise.name);
      notMatched++;
    }
  } else {
    notMatched++;
    console.log('Not matched: ' + mfExercise.name);
  }
}

fs.writeFileSync(OUTPUT_MAPPING_FILE, JSON.stringify(mapping, null, 2));

console.log('\n=== SUMMARY ===');
console.log('Total Mobility Free exercises: ' + mobilityFreeExercises.length);
console.log('Matched: ' + matched);
console.log('Not matched: ' + notMatched);
console.log('Mapping saved to: ' + OUTPUT_MAPPING_FILE);
console.log('Videos copied to: ' + OUTPUT_CLIPS_DIR);