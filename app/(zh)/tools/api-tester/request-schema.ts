import * as z from "zod";

// 定义请求方法选项
export const HTTP_METHODS = [
  "GET",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
  "HEAD",
  "OPTIONS",
] as const;

// 定义表单验证模式
export const formSchema = z.object({
  url: z.string().url({ message: "请输入有效的 URL / Enter a valid URL" }),
  method: z.enum(HTTP_METHODS),
  headers: z.array(
    z.object({
      key: z.string(),
      value: z.string(),
    })
  ),
  body: z.string().optional(),
  name: z.string().optional(),
});

export type FormValues = z.infer<typeof formSchema>;
