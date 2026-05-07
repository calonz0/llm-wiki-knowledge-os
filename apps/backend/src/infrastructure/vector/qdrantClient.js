const fetch = require('node-fetch');
const config = require('../../config');
const logger = require('../observability/logger');

const QDRANT_URL = config.qdrant.url;

async function qdrantRequest(method, path, body) {
  const url = `${QDRANT_URL}${path}`;
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(`Qdrant error ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function checkHealth() {
  try {
    const data = await qdrantRequest('GET', '/healthz');
    return true;
  } catch {
    return false;
  }
}

async function collectionExists(name) {
  try {
    await qdrantRequest('GET', `/collections/${name}`);
    return true;
  } catch {
    return false;
  }
}

async function createCollection(name, vectorSize, distance = 'Cosine') {
  return qdrantRequest('PUT', `/collections/${name}`, {
    vectors: {
      size: vectorSize,
      distance,
    },
    optimizers_config: {
      default_segment_number: 2,
    },
  });
}

async function upsertPoints(collection, points) {
  return qdrantRequest('PUT', `/collections/${collection}/points?wait=true`, {
    points,
  });
}

async function searchPoints(collection, vector, limit = 10, filter = null) {
  const body = {
    vector,
    limit,
    with_payload: true,
    with_vector: false,
  };
  if (filter) {
    body.filter = filter;
  }
  return qdrantRequest('POST', `/collections/${collection}/points/search`, body);
}

async function deletePoints(collection, pointIds) {
  return qdrantRequest('POST', `/collections/${collection}/points/delete?wait=true`, {
    points: pointIds,
  });
}

async function getCollectionInfo(name) {
  return qdrantRequest('GET', `/collections/${name}`);
}

async function countPoints(collection) {
  const data = await qdrantRequest('POST', `/collections/${collection}/points/count`, {
    exact: false,
  });
  return data.result ? data.result.count : 0;
}

module.exports = {
  checkHealth,
  collectionExists,
  createCollection,
  upsertPoints,
  searchPoints,
  deletePoints,
  getCollectionInfo,
  countPoints,
};
