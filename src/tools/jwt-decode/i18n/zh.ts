import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'JWT 解码器',
  short: '查看 JSON Web Token 的头部、声明和过期时间',
  description: '粘贴 JSON Web Token，查看它的头部和载荷，以及签发和过期时间。令牌不会离开这个标签页。',
  keywords: 'jwt json web token 解码 解析 bearer 声明 exp 过期 jws oauth 令牌',
  underTheHood: '令牌被拆成三部分，每部分都用浏览器自带的 API 进行 base64url 解码。这里只读取令牌，不校验签名，因为校验需要密钥或公钥。',
  input: '令牌',
  placeholder: 'eyJhbGciOi…',
  decoded: '解码结果',
  empty: '粘贴令牌即可解码。',
  notVerified: '未校验签名。任何人都能用任意声明生成令牌，除非你的服务器已经验证过，否则不要信任这些值。',
  statusLabel: '状态',
  algorithm: '算法',
  header: '头部',
  payload: '载荷',
  status: {
    valid: '未过期',
    expired: '已过期',
    notYet: '尚未生效',
    noExpiry: '没有过期时间',
  },
  claims: {
    iat: '签发时间',
    nbf: '生效时间',
    exp: '过期时间',
    iss: '签发者',
    sub: '主题',
    aud: '受众',
  },
  errors: {
    parts: '这不是 JWT。令牌由点号分隔的三部分组成。',
    encrypted: '这是加密令牌（JWE），没有解密密钥无法读取。',
    base64: '令牌的某一部分不是有效的 base64url。',
    headerJson: '令牌头部不是有效的 JSON。',
  },
} as const satisfies Messages;
