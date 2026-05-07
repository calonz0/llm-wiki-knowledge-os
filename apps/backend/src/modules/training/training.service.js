const trainingRepo = require('./training.repository');
const fileStorage = require('../../infrastructure/storage/fileStorage');
const logger = require('../../infrastructure/observability/logger');
const path = require('path');

async function createFromFeedback(data) {
  const example = await trainingRepo.createExample({
    sourceType: data.sourceType || 'chat_feedback',
    inputQuestion: data.inputQuestion,
    retrievedContext: data.retrievedContext,
    originalAnswer: data.originalAnswer,
    correctedAnswer: data.correctedAnswer,
    idealAnswer: data.idealAnswer,
    feedbackLabel: data.feedbackLabel,
    metadata: { messageId: data.messageId },
  });
  logger.debug('Training example created', { id: example.id, source: data.sourceType });
  return example;
}

async function createExample(data) {
  return trainingRepo.createExample(data);
}

async function getExamples(filters) {
  const [examples, total] = await Promise.all([
    trainingRepo.findAll(filters),
    trainingRepo.count(),
  ]);
  return { examples, total };
}

async function exportDataset(exportRequest) {
  const { name, description, format, filters } = exportRequest;

  const dataset = await trainingRepo.createDataset({ name, description, format });
  const examples = await trainingRepo.findAll({ ...filters, limit: 10000 });

  let fileContent;
  const filename = `dataset_${dataset.id}_${Date.now()}.${format === 'jsonl_instruction' ? 'jsonl' : 'json'}`;
  const filePath = fileStorage.getDatasetPath(filename);

  switch (format) {
    case 'jsonl_instruction':
      fileContent = examples
        .filter((e) => e.input_question && (e.ideal_answer || e.corrected_answer || e.original_answer))
        .map((e) => JSON.stringify({
          instruction: e.input_question,
          input: e.retrieved_context || '',
          output: e.ideal_answer || e.corrected_answer || e.original_answer,
        }))
        .join('\n');
      break;

    case 'qa_pairs':
      fileContent = JSON.stringify(
        examples
          .filter((e) => e.input_question && e.original_answer)
          .map((e) => ({ question: e.input_question, answer: e.original_answer })),
        null, 2
      );
      break;

    case 'rag_evaluation':
      fileContent = JSON.stringify(
        examples.map((e) => ({
          question: e.input_question,
          context: e.retrieved_context,
          ground_truth: e.ideal_answer || e.corrected_answer,
          model_answer: e.original_answer,
          label: e.feedback_label,
        })),
        null, 2
      );
      break;

    case 'preference_pairs':
      fileContent = examples
        .filter((e) => e.original_answer && e.corrected_answer)
        .map((e) => JSON.stringify({
          prompt: e.input_question,
          chosen: e.corrected_answer,
          rejected: e.original_answer,
        }))
        .join('\n');
      break;

    default:
      fileContent = JSON.stringify(examples, null, 2);
  }

  fileStorage.writeFile(filePath, fileContent);

  const updated = await trainingRepo.updateDataset(dataset.id, {
    status: 'ready',
    file_path: filePath,
    example_count: examples.length,
    updated_at: new Date().toISOString(),
  });

  logger.info('Dataset exported', { datasetId: dataset.id, format, count: examples.length });
  return updated;
}

async function listDatasets() {
  return trainingRepo.listDatasets();
}

async function getDataset(id) {
  const dataset = await trainingRepo.findDatasetById(id);
  if (!dataset) throw new Error(`Dataset not found: ${id}`);
  return dataset;
}

module.exports = {
  createFromFeedback, createExample, getExamples, exportDataset, listDatasets, getDataset,
};
