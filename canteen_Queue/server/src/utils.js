import crypto from 'crypto';
import jwt from 'jsonwebtoken';
export const hashToken = value => crypto.createHash('sha256').update(value).digest('hex');
export const dateKey = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
export const accessToken = user => jwt.sign({sub:user._id,role:user.role},process.env.JWT_ACCESS_SECRET,{expiresIn:`${process.env.ACCESS_TOKEN_MINUTES||15}m`});
export const refreshToken = user => jwt.sign({sub:user._id},process.env.JWT_REFRESH_SECRET,{expiresIn:`${process.env.REFRESH_TOKEN_DAYS||7}d`});
