import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, XCircle } from "lucide-react";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

interface CameraGroupDetail {
  id?: string;
  camera_id: string;
  created_by_id?: string;
}

interface Camera {
  id: string;
  asset_no: string;
  model_name?: string;
  ip_address?: string;
  type?: string;
}

const CameraGroupForm = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const [allCameraList, setAllCameraList] = useState<Camera[]>([]);
  const [availableCameraList, setAvailableCameraList] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState<{
    name: string;
    details: CameraGroupDetail[];
  }>({
    name: "",
    details: [],
  });

  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [cameraSearch, setCameraSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadAllCameraList();
    loadAvailableCameraList();
    if (isEdit) {
      loadGroup();
    }
  }, [id]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadAllCameraList = async () => {
    try {
      const cameraData = await CommonService.GetAll("/CameraList");
      setAllCameraList(cameraData.length > 0 ? cameraData : []);
    } catch (error) {
      console.error("Error loading all camera list:", error);
    }
  };

  const loadAvailableCameraList = async () => {
    try {
      const cameraData = await CommonService.GetAll("/GroupCameraDetailList");
      setAvailableCameraList(cameraData.length > 0 ? cameraData : []);
    } catch (error) {
      console.error("Error loading available camera list:", error);
    }
  };

  const loadGroup = async () => {
    try {
      const groupData: any = await CommonService.GetAll(
        `/GroupCameraById/${id}`,
      );

      setFormData({
        name: groupData?.name ?? "",
        details:
          groupData?.details && groupData.details.length > 0
            ? groupData.details.map((d: any) => ({
                id: d.id,
                camera_id: d.camera_id,
              }))
            : [],
      });
    } catch (error) {
      console.error("Error loading camera group details:", error);
      CommonHelper.ErrorToaster("Unable to load camera group details");
    } finally {
      setLoading(false);
    }
  };

  const getCameraDisplay = (cameraId: string): string => {
    const cam = allCameraList.find((c) => c.id === cameraId);
    return cam
      ? `${cam.model_name} - ${cam?.ip_address ?? ""} - ${cam?.type ?? ""}`
      : cameraId;
  };

  const getAvailableCameras = () => {
    const addedIds = formData.details.map((d) => d.camera_id);

    const ownGroupCameras = allCameraList.filter((c) =>
      addedIds.includes(c.id),
    );

    const merged = [
      ...availableCameraList,
      ...ownGroupCameras.filter(
        (c) => !availableCameraList.some((a) => a.id === c.id),
      ),
    ];

    const notAdded = merged.filter((c) => !addedIds.includes(c.id));

    const text = cameraSearch.trim().toLowerCase();
    if (!text) return notAdded;

    return notAdded.filter((c) => {
      const model_name = c.model_name?.toLowerCase() ?? "";
      const ip = c.ip_address?.toLowerCase() ?? "";
      const type = c.type?.toLowerCase() ?? "";
      return model_name.includes(text) || ip.includes(text) || type.includes(text);
    });
  };

  const handleSelectCamera = (camera: Camera) => {
    setSelectedCameraId(camera.id);
    setCameraSearch(
      `${camera.model_name} - ${camera.ip_address ?? ""} - ${camera.type ?? ""}`,
    );
    setIsDropdownOpen(false);
  };

  const handleAddCamera = () => {
    debugger
    if (!selectedCameraId) {
      CommonHelper.ErrorToaster("Please select a camera to add");
      return;
    }
    if (formData.details.some((d) => d.camera_id === selectedCameraId)) {
      CommonHelper.ErrorToaster("Camera already added to this group");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      details: [
        ...prev.details,
        { camera_id: selectedCameraId, created_by_id: user_id },
      ],
    }));
    setSelectedCameraId("");
    setCameraSearch("");
  };

  const handleRemoveCamera = (cameraId: string) => {
    setFormData((prev) => ({
      ...prev,
      details: prev.details.filter((d) => d.camera_id !== cameraId),
    }));
  };

  const handleCancel = () => {
    navigate("/camera-group");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      CommonHelper.ErrorToaster("Please enter the camera group name");
      return;
    }

    if (formData.details.length === 0) {
      CommonHelper.ErrorToaster("Please add at least one camera");
      return;
    }

    setSubmitting(true);
    try {
      let result;

      if (isEdit) {
        const details = formData.details.map((d) => ({
          ...(d.id ? { id: d.id } : { created_by_id: user_id }),
          camera_id: d.camera_id,
        }));
        const pay = {
          id,
          name: formData.name,
          details,
          updated_by_id: user_id,
        };
        result = await CommonService.CommonPut(pay, `/GroupCameraUpdate`);
        if (result.Type == "S") CommonHelper.SuccessToaster(result.Message);
      } else {
        const details = formData.details.map((d) => ({
          camera_id: d.camera_id,
          created_by_id: user_id,
        }));
        const pay = {
          name: formData.name,
          details,
          created_by_id: user_id,
        };
        result = await CommonService.CommonPost(pay, "/GroupCameraInsert");
        if (result.Type == "S") CommonHelper.SuccessToaster(result.Message);
      }

      if (result.Type == "S") {
        navigate("/camera-group");
      } else {
        CommonHelper.ErrorToaster(result.error || "Operation failed");
      }
    } catch (error) {
      console.error("Error saving camera group:", error);
      CommonHelper.ErrorToaster("An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={handleCancel}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
          type="button"
        >
          <ArrowLeft
            size={20}
            className="text-gray-700 dark:text-white-light"
          />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
            {isEdit ? "Edit Camera Group" : "Add Camera Group"}
          </h2>
          {/* <p className="text-gray-600 dark:text-white-light">
            {isEdit
              ? "Update camera group details"
              : "Create a new camera group"}
          </p> */}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 dark:bg-black dark:border-gray-700">
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white-light">
              Camera Group Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white-light">
              Camera
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div
                className="relative w-full sm:flex-1 min-w-0"
                ref={dropdownRef}
              >
                <input
                  type="text"
                  placeholder="Search by name, IP or type..."
                  value={cameraSearch}
                  onChange={(e) => {
                    setCameraSearch(e.target.value);
                    setSelectedCameraId("");
                    setIsDropdownOpen(true);
                  }}
                  onFocus={() => setIsDropdownOpen(true)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                />
                {isDropdownOpen && (
                  <ul className="absolute z-10 mt-1 w-full bg-white dark:bg-black border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {getAvailableCameras().length > 0 ? (
                      getAvailableCameras().map((camera) => (
                        <li
                          key={camera.id}
                          onClick={() => handleSelectCamera(camera)}
                          className="px-3 py-2 text-sm text-gray-700 dark:text-white-light hover:bg-blue-50 dark:hover:bg-gray-800 cursor-pointer"
                        >
                          {`${camera.model_name} - ${camera.ip_address ?? ""} - ${camera.type ?? ""}`}
                        </li>
                      ))
                    ) : (
                      <li className="px-3 py-2 text-sm text-gray-400">
                        No matching cameras
                      </li>
                    )}
                  </ul>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddCamera}
                className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus size={18} />
                Add Camera
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-white-light">
              Cameras in Group
            </label>
            {formData.details.length > 0 ? (
              <ul className="border border-gray-200 rounded-lg divide-y divide-gray-200">
                {formData.details.map((detail) => (
                  <li
                    key={detail.camera_id}
                    className="flex items-center justify-between px-3 py-2 text-sm text-gray-700 dark:text-white-light"
                  >
                    <span>{getCameraDisplay(detail.camera_id)}</span>
                    <XCircle
                      size={18}
                      className="cursor-pointer text-red-500 shrink-0"
                      onClick={() => handleRemoveCamera(detail.camera_id)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-3 py-2 text-sm text-gray-400 border border-dashed border-gray-300 rounded-lg text-center">
                No cameras added yet
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 items-center border dark:border-gray-light"
            >
              <XCircle />
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2 items-center disabled:opacity-60"
            >
              <Save />
              {isEdit ? "Update" : "Create"} Camera Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CameraGroupForm;
