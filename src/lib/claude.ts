import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { config, require_ } from "./config";

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) {
    _client = new Anthropic({
      apiKey: require_(config.anthropicApiKey, "ANTHROPIC_API_KEY"),
    });
  }
  return _client;
}

/**
 * Convert a Zod schema into a JSON Schema fragment Anthropic's tool API
 * understands. Supports the subset we need (objects, arrays, strings, numbers,
 * booleans, enums, nullables). Good enough for our pipeline schemas.
 */
function zodToJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  if (schema instanceof z.ZodString) {
    const out: Record<string, unknown> = { type: "string" };
    if (schema.description) out.description = schema.description;
    return out;
  }
  if (schema instanceof z.ZodNumber) {
    const out: Record<string, unknown> = { type: "number" };
    if (schema.description) out.description = schema.description;
    return out;
  }
  if (schema instanceof z.ZodBoolean) {
    return { type: "boolean" };
  }
  if (schema instanceof z.ZodEnum) {
    return { type: "string", enum: schema.options };
  }
  if (schema instanceof z.ZodNullable) {
    const inner = zodToJsonSchema(schema.unwrap());
    return { ...inner, nullable: true };
  }
  if (schema instanceof z.ZodOptional) {
    return zodToJsonSchema(schema.unwrap());
  }
  if (schema instanceof z.ZodArray) {
    return {
      type: "array",
      items: zodToJsonSchema(schema.element),
      ...(schema.description ? { description: schema.description } : {}),
    };
  }
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, z.ZodTypeAny>;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [key, value] of Object.entries(shape)) {
      properties[key] = zodToJsonSchema(value);
      if (!(value instanceof z.ZodOptional)) {
        required.push(key);
      }
    }
    return {
      type: "object",
      properties,
      required,
      ...(schema.description ? { description: schema.description } : {}),
    };
  }
  // Fallback: treat as any
  return {};
}

export interface StructuredOptions<T> {
  system: string;
  prompt: string;
  schema: z.ZodSchema<T>;
  schemaName: string;
  schemaDescription?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Ask Claude to produce a structured object matching a Zod schema.
 * Uses Anthropic's tool-use feature with `tool_choice` forcing a single
 * tool call, which is the most reliable way to get well-formed JSON.
 */
export async function askStructured<T>(opts: StructuredOptions<T>): Promise<T> {
  const tool = {
    name: opts.schemaName,
    description: opts.schemaDescription ?? `Return a ${opts.schemaName}`,
    input_schema: zodToJsonSchema(opts.schema as z.ZodTypeAny) as Anthropic.Tool.InputSchema,
  } satisfies Anthropic.Tool;

  const response = await client().messages.create({
    model: config.claudeModel,
    max_tokens: opts.maxTokens ?? 4096,
    temperature: opts.temperature ?? 0.7,
    system: opts.system,
    tools: [tool],
    tool_choice: { type: "tool", name: opts.schemaName },
    messages: [{ role: "user", content: opts.prompt }],
  });

  const toolUse = response.content.find((c) => c.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return a tool use response");
  }
  return opts.schema.parse(toolUse.input);
}

export async function askText(
  system: string,
  prompt: string,
  maxTokens = 1024,
): Promise<string> {
  const response = await client().messages.create({
    model: config.claudeModel,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const textBlock = response.content.find((c) => c.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Claude did not return text");
  }
  return textBlock.text;
}
