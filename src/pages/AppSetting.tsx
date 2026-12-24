import React, { useEffect, useState } from "react";
import { AppSetting } from "../types/types";
import { Edit, Save, XCircle } from "lucide-react";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

const AppSettings = () => {
  const [showModal, setShowModal] = useState(false);
  const [AppSettings, setAppSettings] = useState<AppSetting[]>([]);
  const [editingAppSetting, setEditingAppSetting] = useState<AppSetting | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    key_name: "",
    key_value: "",
  });

  const [searchText, setSearchText] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const filterData = AppSettings.filter((app: any) => {
    const text = searchText.toLowerCase();

    return (
      app.key_name?.toLowerCase().includes(text) ||
      app.key_value?.toLowerCase().includes(text)
    );
  });

  const totalPages = Math.ceil(filterData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filterData.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, itemsPerPage]);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleFirstPage = () => {
    setCurrentPage(1);
  };

  const handleLastPage = () => {
    setCurrentPage(totalPages);
  };

  const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setItemsPerPage(Number(e.target.value));
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push(-1);
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push(-1);
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push(-1);
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push(-1);
        pages.push(totalPages);
      }
    }

    return pages;
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setFormData({
      key_name: "",
      key_value: "",
    });
    setEditingAppSetting(null);
  };

  const loadData = async () => {
      try {
        setLoading(true);
        const AppSettingData = await CommonService.GetAll("/AppSettingsList"); 
  
        // console.log("data from backend for blocks: ", AppSettingData);
  
        if (AppSettingData.length > 0) {
          setAppSettings(AppSettingData);
        } else setAppSettings([]);
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    };

  const handleEdit = (AppSetting: AppSetting) => {
    setEditingAppSetting(AppSetting);
    setFormData({
      key_name: AppSetting.key_name,
      key_value: AppSetting.key_value,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    
    e.preventDefault();
    if (!editingAppSetting) return;

    try {
      const payload = {
        key_name: formData.key_name,
        key_value: formData.key_value,
        id: editingAppSetting?.id,
      };

      const result = await CommonService.CommonPut(
        payload,
        `/AppSettingsUpdate` 
      );

      if (result.Type == "S") {
        CommonHelper.SuccessToaster(result.Message);
        await loadData();
        setShowModal(false);
        resetForm();
      } else {
        CommonHelper.ErrorToaster(result.error || "Operation failed");
      }
    } catch (error) {
      console.error("Error saving AppSetting:", error);
      CommonHelper.ErrorToaster("An error occurred");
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
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">App Settings</h2>
          <p className="text-gray-600 dark:text-white-light">Manage App Settings in the organisation</p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search..."
            className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 text-black dark:text-white-light dark:bg-black"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.map((AppSetting) => (
                <tr key={AppSetting.id} className="hover:bg-gray-50 dark:text-white-light dark:bg-black dark:bg-gray-800">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {/* <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {(AppSetting.key_name?.charAt(0) || "").toUpperCase()}
                          </span>
                        </div>
                      </div> */}
                      <div className="">
                        <div className="text-sm font-medium text-gray-900">
                          {AppSetting.key_name || "-"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {AppSetting.key_value || "-"}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleEdit(AppSetting)}
                        className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                      >
                        <Edit size={20} className="!text-white" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filterData.length > 0 && (
          <div className="flex items-center justify-between m-3 px-4 dark:text-white-light dark:bg-black flex-wrap gap-3">
            {/* LEFT SIDE: items per page + entries text */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                  Show
                </label>
                <select
                  value={itemsPerPage}
                  onChange={handleItemsPerPageChange}
                  className="px-2 py-1 border rounded-lg text-sm text-gray-600 dark:text-white-light dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={5}>5</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                </select>
                <span className="text-sm text-gray-700 dark:text-white-light whitespace-nowrap">
                  entries
                </span>
              </div>

              <div className="text-sm text-gray-700 dark:text-white-light">
                Showing {indexOfFirstItem + 1} to{" "}
                {Math.min(indexOfLastItem, filterData.length)} of{" "}
                {filterData.length} entries
              </div>
            </div>

            {/* RIGHT SIDE: << < page numbers > >> */}
            <ul className="inline-flex items-center gap-1">
              <li>
                <button
                  type="button"
                  onClick={handleFirstPage}
                  disabled={currentPage === 1}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {"<<"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === 1
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {"<"}
                </button>
              </li>

              {getPageNumbers().map((pageNum, index) => (
                <li key={index}>
                  {pageNum === -1 ? (
                    <span className="flex justify-center px-3.5 py-2">...</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                        currentPage === pageNum
                          ? "text-primary border-primary dark:border-primary dark:text-white-light"
                          : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )}
                </li>
              ))}

              <li>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {">"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleLastPage}
                  disabled={currentPage === totalPages}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages
                      ? "text-gray-400 border-gray-200 cursor-not-allowed"
                      : "text-dark hover:text-primary border-white-light dark:border-[#191e3a] hover:border-primary dark:hover:border-primary dark:text-white-light"
                  }`}
                >
                  {">>"}
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full dark:border-white-light dark:bg-black">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light">
                {editingAppSetting ? "Edit AppSetting" : "Add AppSetting"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">
                  {" "}
                  Name
                </label>
                <input
                  type="text"
                  value={formData.key_name}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">
                  Value
                </label>
                <input
                  type="text"
                  value={formData.key_value}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      key_value: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 border dark:border-white-light"
                >
                  <XCircle />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2"
                >
                  <Save />
                  Update App Setting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppSettings;
