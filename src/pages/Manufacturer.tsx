import React, { useEffect, useState } from "react";
import { Manufacturer } from "../types/types";
import { Edit, Plus, Save, Trash2, XCircle } from "lucide-react";
import Swal from "sweetalert2";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";

const Manufacturers = () => {
  const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;

  const [showModal, setShowModal] = useState(false);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [editingManufacturer, setEditingManufacturer] =
    useState<Manufacturer | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    mainstream_url: "",
    substream_url: "",
    mobile_url: "",
    display_order: 0,
  });

  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Search
  const filterData = manufacturers.filter((manufacturer) => {
    const text = searchText.toLowerCase();

    return (
      manufacturer.name?.toLowerCase().includes(text) ||
      manufacturer.mainstream_url?.toLowerCase().includes(text) ||
      manufacturer.substream_url?.toLowerCase().includes(text) ||
      manufacturer.mobile_url?.toLowerCase().includes(text)
    );
  });

  // Pagination
  const totalPages = Math.ceil(filterData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentItems = filterData.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, itemsPerPage]);

  useEffect(() => {
    loadData();
  }, []);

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
    if (totalPages > 0) {
      setCurrentPage(totalPages);
    }
  };

  const handleItemsPerPageChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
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

        for (
          let i = currentPage - 1;
          i <= currentPage + 1;
          i++
        ) {
          pages.push(i);
        }

        pages.push(-1);
        pages.push(totalPages);
      }
    }

    return pages;
  };

  // Reset Form
  const resetForm = () => {
    setFormData({
      name: "",
      mainstream_url: "",
      substream_url: "",
      mobile_url: "",
      display_order: 0,
    });

    setEditingManufacturer(null);
  };

  // Load Manufacturers
  const loadData = async () => {
    try {
      setLoading(true);

      const manufacturerData = await CommonService.GetAll(
        "/ManufacturerList"
      );

      setManufacturers(
        Array.isArray(manufacturerData) ? manufacturerData : []
      );
    } catch (error) {
      console.error("Error loading manufacturers:", error);
      CommonHelper.ErrorToaster("Unable to load data");
    } finally {
      setLoading(false);
    }
  };

  // Edit Manufacturer
  const handleEdit = (manufacturer: Manufacturer) => {
    setEditingManufacturer(manufacturer);

    setFormData({
      name: manufacturer.name || "",
      mainstream_url: manufacturer.mainstream_url || "",
      substream_url: manufacturer.substream_url || "",
      mobile_url: manufacturer.mobile_url || "",
      display_order: manufacturer.display_order || 0,
    });

    setShowModal(true);
  };

  // Delete Manufacturer
  const handleDelete = async (manufacturer: Manufacturer) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: "You want to Delete " + manufacturer.name + "!",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "red",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res: any = await CommonService.CommonDelete(
            `/ManufacturerDelete/${manufacturer.id}`
          );

          if (res.Type === "S") {
            await loadData();
            CommonHelper.SuccessToaster(res.Message);
          } else {
            if (
              res?.Message?.includes(
                "Integrity constraint violation: 1451"
              )
            ) {
              CommonHelper.ErrorToaster(
                "Manufacturer cannot be deleted because it is referenced elsewhere"
              );
            } else {
              CommonHelper.ErrorToaster(
                res.Message || "Delete operation failed"
              );
            }
          }
        } catch (error) {
          console.error("Error deleting manufacturer:", error);
          CommonHelper.ErrorToaster("An error occurred");
        }
      }
    });
  };

  // Insert / Update Manufacturer
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      CommonHelper.ErrorToaster("Please enter the manufacturer name");
      return;
    }

    if (formData.display_order <= 0) {
      CommonHelper.ErrorToaster("Please enter the display order");
      return;
    }

    try {
      let result: any;

      if (editingManufacturer) {
        const pay = {
          id: editingManufacturer.id,
          name: formData.name.trim(),
          mainstream_url: formData.mainstream_url.trim(),
          substream_url: formData.substream_url.trim(),
          mobile_url: formData.mobile_url.trim(),
          display_order: formData.display_order,
          updated_by_id: user_id,
        };

        result = await CommonService.CommonPut(
          pay,
          "/ManufacturerUpdate"
        );
      } else {
        result = await CommonService.CommonPost(
          {
            name: formData.name.trim(),
            mainstream_url: formData.mainstream_url.trim(),
            substream_url: formData.substream_url.trim(),
            mobile_url: formData.mobile_url.trim(),
            display_order: formData.display_order,
            created_by_id: user_id,
          },
          "/ManufacturerInsert"
        );
      }

      if (result.Type === "S") {
        CommonHelper.SuccessToaster(result.Message);

        await loadData();

        setShowModal(false);
        resetForm();
      } else {
        CommonHelper.ErrorToaster(
          result.Message || "Operation failed"
        );
      }
    } catch (error) {
      console.error("Error saving manufacturer:", error);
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
      {/* Page Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
            Manufacturer Details
          </h2>

          <p className="text-gray-600 dark:border-white-light">
            Manage Manufacturers
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Manufacturer
          </button>

          <input
            type="text"
            placeholder="Search..."
            className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 text-black dark:border-white-light dark:bg-black"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </div>

      {/* Manufacturer Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Manufacturer
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mainstream URL
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Substream URL
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mobile URL
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Display Order
                </th>

                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems.length > 0 ? (
                currentItems.map((manufacturer) => (
                  <tr
                    key={manufacturer.id}
                    className="hover:bg-gray-50 dark:text-white-light dark:bg-black dark:hover:bg-gray-800"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-semibold text-gray-800 dark:text-white">
                        {manufacturer.name}
                    </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500 dark:text-white-light max-w-xs truncate">
                        {manufacturer.mainstream_url || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500 dark:text-white-light max-w-xs truncate">
                        {manufacturer.substream_url || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500 dark:text-white-light max-w-xs truncate">
                        {manufacturer.mobile_url || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500 dark:text-white-light">
                        {manufacturer.display_order}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEdit(manufacturer)}
                          className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                        >
                          <Edit size={20} className="!text-white" />
                        </button>

                        <button
                          onClick={() => handleDelete(manufacturer)}
                          className="bg-red-600 hover:bg-red-700 flex items-center gap-1 rounded-full p-2"
                        >
                          <Trash2 size={20} className="!text-white" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-500 dark:text-white-light"
                  >
                    No manufacturers found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filterData.length > 0 && (
          <div className="flex items-center justify-between m-3 px-4 dark:text-white-light dark:bg-black flex-wrap gap-3">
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
                    <span className="flex justify-center px-3.5 py-2">
                      ...
                    </span>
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
                  disabled={currentPage === totalPages || totalPages === 0}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages || totalPages === 0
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
                  disabled={currentPage === totalPages || totalPages === 0}
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${
                    currentPage === totalPages || totalPages === 0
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full border dark:border-white-light dark:bg-black dark:text-white-light">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light">
                {editingManufacturer
                  ? "Edit Manufacturer"
                  : "Add Manufacturer"}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Manufacturer Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Manufacturer Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      name: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Mainstream URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Mainstream URL
                </label>

                <input
                  type="url"
                  value={formData.mainstream_url}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      mainstream_url: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/mainstream"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                />
              </div>

              {/* Substream URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Substream URL
                </label>

                <input
                  type="url"
                  value={formData.substream_url}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      substream_url: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/substream"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                />
              </div>

              {/* Mobile URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Mobile URL
                </label>

                <input
                  type="url"
                  value={formData.mobile_url}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      mobile_url: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/mobile"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                />
              </div>

              {/* Display Order */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                  Display Order <span className="text-red-500">*</span>
                </label>

                <input
                  type="number"
                  min={1}
                  value={formData.display_order}
                  onChange={(e) =>
                    setFormData((prevData) => ({
                      ...prevData,
                      display_order: e.target.value
                        ? parseInt(e.target.value)
                        : 0,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                  required
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 items-center border dark:border-white-light"
                >
                  <XCircle />
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2 items-center"
                >
                  <Save />
                  {editingManufacturer ? "Update" : "Create"} Manufacturer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Manufacturers;
