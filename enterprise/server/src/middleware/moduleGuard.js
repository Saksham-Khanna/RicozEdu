import { Institution } from "../models/institution.model.js";
import { ApiError } from "../utils/http.js";

export function checkModule(moduleName) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.institutionId) {
        return next(); // super admin or platform level
      }
      const inst = await Institution.findById(req.user.institutionId);
      if (!inst) throw new ApiError(404, "Institution not found");
      if (inst.enabledModules && inst.enabledModules[moduleName] === false) {
        throw new ApiError(403, `The ${moduleName} module is currently disabled for your institution.`);
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}
