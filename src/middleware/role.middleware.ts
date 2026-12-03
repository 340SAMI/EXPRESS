import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../modules/auth/type.auth";

export const requireRole =(role: UserRole) =>{

return  (req :Request, res :Response, next : NextFunction) => {
    if (req.user?.role !== role) {
      res.status(403).json({
        success: false,
        message: "Forbidden role",
      });
      return;
    }

    next();}
}