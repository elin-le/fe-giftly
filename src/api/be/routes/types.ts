import type { Ctx } from '../http'

/** Một route FE → BE: `pattern` khớp đường dẫn FE, `handler` gọi BE rồi trả dữ liệu đúng hình dạng FE mong đợi. */
export interface Route {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete'
  pattern: RegExp
  handler: (ctx: Ctx, match: RegExpMatchArray) => Promise<unknown>
}
