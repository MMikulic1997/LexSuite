import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import type { JwtPayload } from "@lexsuite/shared";

declare global {
  namespace Express {
    interface Request {
      user: JwtPayload;
    }
  }
}

const JWT_SECRET = "lexsuite-secret-2025";

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers["authorization"];
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Niste autorizirani." });
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = {
      userId:   payload.userId,
      email:    payload.email,
      role:     payload.role,
      officeId: payload.officeId,
    };
    next();
  } catch {
    res.status(401).json({ error: "Token nije valjan ili je istekao." });
  }
}
