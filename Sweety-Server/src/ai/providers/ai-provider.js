class AiProvider {
  constructor({ id, isMock }) {
    if (new.target === AiProvider) {
      throw new TypeError('AiProvider is an abstract provider contract');
    }

    this.id = id;
    this.isMock = isMock;
  }

  async generate(_request) {
    throw new Error('AI provider must implement generate');
  }
}

module.exports = AiProvider;
