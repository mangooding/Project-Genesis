'use strict';

const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, 'src', name), 'utf8').replace(/\r\n/g, '\n');
// Keep the model bundle callable in an offline worker without duplicating
// its source in the single-file build. The UI still loads it synchronously.
function script(file) {
  if (file === 'genesis-metrics.js') return 'function installGenesisModels(Dao){\n' + read(file);
  if (file === 'genesis-locality.js') return read(file) + '\n}\ninstallGenesisModels(Dao);';
  return read(file);
}
const html = read('main.html')
  .replace('/*css*/', () => ['style.css','experiments.css','micro.css','paradox.css','imaginary.css','projection.css','memory.css','possibility.css','relation.css','awareness.css','laws.css','will.css','meaning.css','existence.css','identity.css','boundary.css','emergence.css','life.css','evolution.css','symbiosis.css','conflict.css','trust.css','deception.css','realms.css','dao.css','genesis.css','genesis-sense.css','genesis-inner.css','genesis-agency.css','genesis-choice.css','genesis-motive.css','genesis-meta.css','genesis-subject.css','genesis-other.css','genesis-culture.css','genesis-idea.css','genesis-inquiry.css','genesis-unseen.css','genesis-nested.css','genesis-causal.css','genesis-lawbirth.css','genesis-reality.css','genesis-first.css','genesis-logic.css','genesis-horizon.css','genesis-still.css','genesis-shared.css','genesis-we.css','genesis-spark.css','genesis-reflex.css','genesis-persist.css','genesis-fork.css','genesis-past.css','genesis-now.css','genesis-locality.css'].map(read).join('\n'))
  .replace('/*scripts*/', () => ['engine.js', 'pairs.js', 'cosmos.js', 'parallel-ui.js',
    'micro-engine.js','micro-analysis.js','micro-view.js','micro-ui.js',
    'paradox-model.js','paradox-observers.js','paradox-view.js','paradox-ui.js',
    'imaginary-model.js','imaginary-chart.js','imaginary-view.js','imaginary-ui.js',
    'projection-model.js','projection-analysis.js','projection-view.js','projection-ui.js',
    'memory-model.js','memory-view.js','memory-ui.js',
    'possibility-model.js','possibility-view.js','possibility-ui.js',
    'relation-model.js','relation-view.js','relation-ui.js',
    'awareness-model.js','awareness-view.js','awareness-ui.js',
    'laws-model.js','laws-view.js','laws-ui.js',
    'will-model.js','will-view.js','will-ui.js',
    'meaning-model.js','meaning-view.js','meaning-ui.js',
    'existence-model.js','existence-view.js','existence-ui.js',
    'identity-model.js','identity-view.js','identity-ui.js',
    'boundary-model.js','boundary-view.js','boundary-ui.js',
    'emergence-model.js','emergence-view.js','emergence-ui.js',
    'life-model.js','life-view.js','life-ui.js',
    'evolution-model.js','evolution-view.js','evolution-ui.js',
    'symbiosis-model.js','symbiosis-view.js','symbiosis-ui.js',
    'conflict-model.js','conflict-view.js','conflict-ui.js',
    'trust-model.js','trust-view.js','trust-ui.js',
    'deception-model.js','deception-view.js','deception-ui.js',
    'dao-model.js','dao-geometry.js','dao-dynamics.js','dao-logic.js',
    'atlas.js','dao-ui.js','genesis-metrics.js','genesis-model.js','genesis-trace.js','genesis-shape.js','genesis-traits.js',
    'genesis-mask.js','genesis-copy.js','genesis-relay.js','genesis-loop.js','genesis-selection.js','genesis-selection-stats.js','genesis-ecosystem.js',
    'genesis-habitat-events.js','genesis-habitat.js','genesis-sense.js','genesis-sense-study.js','genesis-inner.js','genesis-inner-study.js','genesis-agency.js','genesis-choice.js','genesis-choice-study.js','genesis-motive.js','genesis-motive-study.js','genesis-meta.js','genesis-meta-study.js','genesis-subject.js','genesis-subject-study.js','genesis-other.js','genesis-other-study.js','genesis-culture.js','genesis-culture-study.js','genesis-idea.js','genesis-idea-study.js','genesis-inquiry.js','genesis-inquiry-study.js','genesis-unseen.js','genesis-unseen-study.js','genesis-nested-field.js','genesis-nested.js','genesis-causal.js','genesis-causal-study.js','genesis-causal-spectrum.js','genesis-lawbirth.js','genesis-lawbirth-study.js','genesis-reality.js','genesis-reality-study.js','genesis-first.js','genesis-logic.js','genesis-horizon.js','genesis-still.js','genesis-shared.js','genesis-we.js','genesis-spark.js','genesis-reflex.js','genesis-persist.js','genesis-fork.js','genesis-past.js','genesis-now.js','genesis-locality.js',
    'genesis-view.js','genesis-traits-ui.js','genesis-copy-ui.js','genesis-relay-ui.js','genesis-loop-ui.js',
    'genesis-selection-ui.js','genesis-ecosystem-ui.js','genesis-habitat-ui.js','genesis-sense-ui.js','genesis-inner-ui.js','genesis-agency-ui.js','genesis-choice-ui.js','genesis-motive-ui.js','genesis-meta-ui.js','genesis-subject-ui.js','genesis-other-ui.js','genesis-culture-ui.js','genesis-idea-ui.js','genesis-inquiry-ui.js','genesis-unseen-ui.js','genesis-nested-ui.js','genesis-causal-ui.js','genesis-lawbirth-ui.js','genesis-reality-ui.js','genesis-first-ui.js','genesis-logic-ui.js','genesis-horizon-ui.js','genesis-still-ui.js','genesis-shared-ui.js','genesis-we-ui.js','genesis-spark-ui.js','genesis-reflex-ui.js','genesis-persist-ui.js','genesis-fork-ui.js','genesis-past-ui.js','genesis-now-ui.js','genesis-locality-ui.js','genesis-watch.js','genesis-ui.js',
    'ui.js','preview.js'].map(script).join('\n;\n'));
const target = path.join(__dirname, 'index.html');

if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== html) {
    throw new Error('index.html differs from src/. Run node build.cjs to regenerate it.');
  }
  console.log('index.html matches src/.');
} else {
  fs.writeFileSync(target, html);
  console.log('Built index.html');
}
