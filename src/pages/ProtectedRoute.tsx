import React from "react";
import { CommonHelper } from "../helper/helper";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }: any) => {
  const protectedPages=["Blocks","Floors","Section","NVR","Cameras","Location"];
  const user = CommonHelper.GetLocalStorage(CommonHelper.UserStorageName, true);
  // const navigate = useNavigate();
  // console.log('user role: ',user);
  // console.log('checking from protected route: ',children);
  if (!user.api_token) {
    // console.log('checking protected route: ',user.api_token);
    return <Navigate to="/" replace />;
  }
  if (user?.user_role?.name!=="Super Admin" && protectedPages.includes(children?.type?.name)) {
    // console.log('checking protected route: ',user.api_token);
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

export default ProtectedRoute;
