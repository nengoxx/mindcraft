import OpenAIApi from 'openai';
import { getKey, hasKey } from '../utils/keys.js';
import { strictFormat } from '../utils/text.js';

export class GPT {
    static prefix = 'openai';
    constructor(model_name, url, params) {
        this.model_name = model_name;
        this.params = params;
        this.url = url; // store so that we know whether a custom URL has been set

        let config = {};
        if (url)
            config.baseURL = url;

        if (hasKey('OPENAI_ORG_ID'))
            config.organization = getKey('OPENAI_ORG_ID');

        config.apiKey = getKey('OPENAI_API_KEY');

        this.openai = new OpenAIApi(config);
    }

    async sendRequest(turns, systemMessage, stop_seq=null, options={}) {
        let model = this.model_name || "gpt-5.4-mini";

        let res = null;

        try {
            console.log('Awaiting openai api response from model', model);
            // if a custom URL is set, use chat.completions
            // because custom "OpenAI-compatible" endpoints likely do not have responses endpoint
            if (this.url) {
                let messages = [{'role': 'system', 'content': systemMessage}].concat(turns);
                messages = strictFormat(messages);
                // Fork carry (PT-4, PT-5): the turns are formatted once and carry no
                // `***` marker, so `stop` is sent only when the caller or the
                // profile's params name one (`***` in code or markdown would be cut).
                const pack = {
                    model: model,
                    messages,
                    ...(stop_seq ? { stop: stop_seq } : {}),
                    ...(this.params || {})
                };
                let completion = await this.openai.chat.completions.create(pack, options);
                // Fork carry (I1-15, DECISIONS 2026-11-14): `length` is a reply cut
                // at max_tokens, not a context overflow, so it is never re-sent
                // with a shorter context (that looped up to about 15 calls); it
                // fails as this one call, with the stand-in reply below.
                if (completion.choices[0].finish_reason == 'length')
                    throw new Error('Reply cut at max_tokens');
                console.log('Received.');
                const { content, tool_calls } = completion.choices[0].message;
                res = content;
                // Fork carry (PT-8): a native tool call with no text goes back as
                // text, so the command layer can say how to write the command.
                if (!content && tool_calls?.length)
                    res = tool_calls.map(call => `<tool_call>${JSON.stringify({ name: call.function?.name, arguments: call.function?.arguments })}</tool_call>`).join('\n');
            } 
            // otherwise, use responses
            else {
                const marker = stop_seq ?? '***';
                let messages = strictFormat(turns);
                messages = messages.map(message => {
                    message.content += marker;
                    return message;
                });
                const response = await this.openai.responses.create({
                    model: model,
                    instructions: systemMessage,
                    input: messages,
                    ...(this.params || {})
                }, options);
                console.log('Received.');
                res = response.output_text;
                let stop_seq_index = res.indexOf(marker);
                res = stop_seq_index !== -1 ? res.slice(0, stop_seq_index) : res;
            }
        }
        catch (err) {
            if (options.signal?.aborted || err.name === 'AbortError' || err.name === 'APIUserAbortError') throw err;
            if ((err.message == 'Context length exceeded' || err.code == 'context_length_exceeded') && turns.length > 1) {
                console.log('Context length exceeded, trying again with shorter context.');
                return await this.sendRequest(turns.slice(1), systemMessage, stop_seq, options);
            } else if (err.message.includes('image_url')) {
                console.log(err);
                res = 'Vision is only supported by certain models.';
            } else {
                console.log(err);
                res = 'My brain disconnected, try again.';
            }
        }
        return res;
    }

    async sendVisionRequest(messages, systemMessage, imageBuffer) {
        const imageMessages = [...messages];
        imageMessages.push({
            role: "user",
            content: [
                { type: "input_text", text: systemMessage },
                {
                    type: "input_image",
                    image_url: `data:image/jpeg;base64,${imageBuffer.toString('base64')}`
                }
            ]
        });
        
        return this.sendRequest(imageMessages, systemMessage);
    }

    async embed(text) {
        if (text.length > 8191)
            text = text.slice(0, 8191);
        const embedding = await this.openai.embeddings.create({
            model: this.model_name || "text-embedding-3-small",
            input: text,
            encoding_format: "float",
        });
        return embedding.data[0].embedding;
    }

}

const sendAudioRequest = async (text, model, voice, url) => {
    const payload = {
        model: model,
        voice: voice,
        input: text
    }

    let config = {};

    if (url)
        config.baseURL = url;

    if (hasKey('OPENAI_ORG_ID'))
        config.organization = getKey('OPENAI_ORG_ID');

    config.apiKey = getKey('OPENAI_API_KEY');

    const openai = new OpenAIApi(config);

    const mp3 = await openai.audio.speech.create(payload);
    const buffer = Buffer.from(await mp3.arrayBuffer());
    const base64 = buffer.toString("base64");
    return base64;
}

export const TTSConfig = {
    sendAudioRequest: sendAudioRequest,
    baseUrl: 'https://api.openai.com/v1',
}
