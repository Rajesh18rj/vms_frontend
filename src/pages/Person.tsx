import { Download, Edit, Plus, Save, Trash2, Upload, XCircle } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import ExcelJS from "exceljs";
import axios from "axios";
import { CommonService } from "../service/commonservice.page";
import { CommonHelper } from "../helper/helper";
import Swal from "sweetalert2";
import IconX from "../components/Icon/IconX";
import noImage from "../../public/assets/images/noImg.png";
import { Person } from "../types/types";

// CommonService.CommonPost JSON-stringifies its payload, which turns a
// FormData object into "{}" (FormData entries aren't enumerable own
// properties). The bulk-upload endpoint needs real multipart/form-data,
// so this one call goes straight through axios instead of CommonPost.
// TODO: point this at the same base URL CommonService uses internally.
const API_BASE_URL = "https://blheaven.camlytix.ai/admin/api";  // For server Connection
// const API_BASE_URL = "http://192.168.29.62:8000/api";    // For local Connection
// const API_BASE_URL = "/api";                                     // For Build 


const Persons = () => {
  const [showModal, setShowModal] = useState(false);
  const [Persons, setPersons] = useState<any[]>([]);
  const [category, setCategory] = useState<any[]>([]);
  const [department, setDepartment] = useState<any[]>([]);
  const [designation, setDesignation] = useState<any[]>([]);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    gender: "",
    register_number: "",
    mobile_number: "",
    email: "",
    image: "",
    category_id: "",
    department_id: "",
    designation_id: "",
    contact_person_name: "",
    contact_person_number: "",
    is_active: 0,
  });

  const [searchText, setSearchText] = useState("");
  const [error, setError] = useState({
    mobile_number: "",
    contact_person_number: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5); // now changeable, default 10

  // ---- Bulk Import (xlsx) state ----
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  const handleMobileNumberChange = (e, fieldName) => {
    const value = e.target.value.replace(/\D/g, ""); // only numbers

    setFormData((prev) => ({
      ...prev,
      [fieldName]: value, // dynamic key (mobile_number / contact_person_number)
    }));

    const errorMessage = validateMobileNumber(value);
    setError((prev) => ({
      ...prev,
      [fieldName]: errorMessage,
    }));
  };


  const filterData = Persons?.filter((st: any) => {
    const text = searchText?.toLowerCase();

    return (
      st.name?.toLowerCase().includes(text) ||
      st.register_number?.toLowerCase().includes(text) ||
      st.category?.name?.toLowerCase().includes(text) ||
      st.designation?.name.toLowerCase().includes(text) ||
      st.department?.name?.toLowerCase().includes(text)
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

  const handleItemsPerPageChange = (e) => {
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
      id: "",
      name: "",
      gender: "",
      register_number: "",
      mobile_number: "",
      email: "",
      category_id: "",
      image: "",
      department_id: "",
      designation_id: "",
      contact_person_name: "",
      contact_person_number: "",
      is_active: 0,
    });
    setEditingPerson(null);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [PersonData, CategoryData, DesignationData] =
        await Promise.all([
          CommonService.GetAll("/PersonList"),
          CommonService.GetAll("/CategoryList"),
          // CommonService.GetAll("/DepartmentList"),
          CommonService.GetAll("/DesignationList"),
        ]);
      if (PersonData.length > 0) {
        setPersons(PersonData);
      } else setPersons([]);
      if (CategoryData.length > 0) {
        setCategory(CategoryData);

      } else setCategory([]);
      // if (DepartmentData.length > 0) {
      //   setDepartment(DepartmentData);
      // } else setDepartment([]);
      // if (DesignationData.length > 0) {
      //   setDesignation(DesignationData);
      // } else setDesignation([]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategoryById = async (id) => {

    try {
      const DepartmentData = await CommonService.GetAll(`/DepartmentByCategoryId/${id}`);
      if (DepartmentData.length > 0) {
        setDepartment(DepartmentData);
      } else {
        setDepartment([])
      }
    }
    catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartmentById = async (id) => {

    try {
      const DesignationData = await CommonService.GetAll(`/DesignationByDepartmentId/${id}`);
      if (DesignationData.length > 0) {
        setDesignation(DesignationData);
      } else {
        setDesignation([])
      }
    }
    catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };


  const handleEdit = (payload: Person) => {
    setEditingPerson(payload);
    setFormData({
      id: payload.id,
      name: payload.name,
      gender: payload.gender,
      register_number: payload.register_number,
      mobile_number: payload.mobile_number,
      email: payload.email,
      image: payload.image,
      category_id: payload.category_id,
      department_id: payload.department_id,
      designation_id: payload.designation_id,
      contact_person_name: payload.contact_person_name,
      contact_person_number: payload.contact_person_number,
      is_active: payload.is_active ?? 0,
    });
    fetchCategoryById(payload.category_id);
    fetchDepartmentById(payload.department_id);
    setShowModal(true);
  };

  const handleDelete = async (stu: Person) => {
    Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: "You want to Delete " + " " + stu.name + "!",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "red",
      padding: "2em",
      customClass: { popup: "sweet-alerts" },
    }).then(async (result) => {
      if (result.value) {
        let res: any;
        res = await CommonService.CommonDelete(`/PersonDelete/${stu.id}`);
        // console.log("resp from delete: ", res);
        if (res.Type == "S") {
          await loadData();
          CommonHelper.SuccessToaster(res.Message);
        } else {
          CommonHelper.ErrorToaster(res.Message);
        }
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();


    try {
      let result;
      if (editingPerson) {
        // ensure id is present before calling update
        if (editingPerson.id == null) {
          CommonHelper.ErrorToaster("Invalid Person id");
          return;
        }

        const pay = { ...formData, id: editingPerson.id };
        result = await CommonService.CommonPut(pay, `/PersonUpdate`);
        if (result.Type == "S") CommonHelper.SuccessToaster(result.Message);
      } else {
        result = await CommonService.CommonPost(
          {
            ...formData,
            created_by_id: "b5cec1c6-8783-4e60-b88b-d49d8ae658a7",
            is_active: 1,
          },
          "/PersonInsert"
        );
        if (result.Type == "S") CommonHelper.SuccessToaster(result.Message);
      }

      if (result && result.Type == "S") {
        await loadData();
        setShowModal(false);
        resetForm();
      } else {
        CommonHelper.ErrorToaster(
          (result && result.Message) || "Operation failed"
        );
      }
    } catch (error) {
      CommonHelper.ErrorToaster("An error occurred");
    }
  };

  const validateMobileNumber = (value) => {
    if (!value) return ""; // not required — empty is fine
    const regex = /^[0-9]{10}$/; // Ensures exactly 10 digits when provided
    if (!regex.test(value)) return "Mobile number must be exactly 10 digits.";
    return "";
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleFileChange = async (event, inputType) => {
    const file = event.target.files[0];
    if (!file) return;
    const fileType = file.type;
    if (fileType.startsWith("image/")) {
      const pbase64 = await convertToBase64(file);
      // console.log("base64 image string: ", pbase64);
      // const removePrefix = (base64 as string).split(",")[1];
      setFormData((prevData) => ({
        ...prevData,
        image: pbase64 as string,
      }));
    }
  };

  // ---- Download bulk-upload xlsx template (bold header, spaced columns) ----
  const handleDownloadTemplate = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Employees");

      const headers = [
        "Name",
        "Gender",
        "Register Number",
        "Mobile Number",
        "Email",
        "Address",
        "Category",
        "Department",
        "Designation",
        "Contact Person Name",
        "Contact Person Number",
      ];

      worksheet.columns = headers.map((header) => ({
        header,
        key: header,
        width: 25,
      }));

      const headerRow = worksheet.getRow(1);
      headerRow.height = 22;
      headerRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.alignment = { horizontal: "center", vertical: "middle" };
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Bulk_Upload_Template.xlsx";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating template:", error);
      CommonHelper.ErrorToaster("Failed to generate template");
    }
  };

  // ---- Bulk Import xlsx ----
  const handleBulkImportClick = () => {
    setBulkFile(null);
    setShowBulkImportModal(true);
  };

  const handleBulkFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setBulkFile(file || null);
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      CommonHelper.ErrorToaster("Please choose a file to upload");
      return;
    }

    const bulkFormData = new FormData();
    bulkFormData.append("file", bulkFile);
    bulkFormData.append(
      "created_by_id",
      "b5cec1c6-8783-4e60-b88b-d49d8ae658a7"
    );

    setImporting(true);
    try {
      // Direct axios call — CommonService.CommonPost JSON-stringifies the
      // payload, which breaks FormData (that's why you saw "file": {}).
      const response = await axios.post(
        `${API_BASE_URL}/PersonBulkUpload`,
        bulkFormData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const res = response.data;

      if (res?.Type === "S") {
        CommonHelper.SuccessToaster(res.Message || "Upload completed");
        setShowBulkImportModal(false);
        setBulkFile(null);
        await loadData();
      } else {
        CommonHelper.ErrorToaster(res?.Message || "Upload failed");
      }
    } catch (error) {
      console.error("Error uploading bulk file:", error);
      CommonHelper.ErrorToaster("An error occurred while uploading the file");
    } finally {
      setImporting(false);
    }
  };

  const updateCameraStatus = async (payload: typeof formData) => {

    try {
      const pay = {
        id: payload.id,
        name: payload.name,
        gender: payload.gender,
        register_number: payload.register_number,
        mobile_number: payload.mobile_number,
        email: payload.email,
        image: payload.image,
        category_id: payload.category_id,
        department_id: payload.department_id,
        designation_id: payload.designation_id,
        contact_person_name: payload.contact_person_name,
        contact_person_number: payload.contact_person_number,
        is_active: payload.is_active,
      };
      const result = await CommonService.CommonPut(pay, `/PersonUpdate`);

      if (result.Type == "S") {
        CommonHelper.SuccessToaster(
          result.Message || "Status updated successfully"
        );
        await loadData(); // refresh table
      } else {
        CommonHelper.ErrorToaster(result.Message || "Failed to update Person");
      }
    } catch (error) {
      console.error("Error updating Person:", error);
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
    <div className="p-6 dark:text-white-light dark:bg-black">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white-light">
            Employee Details
          </h2>
          <p className="text-gray-600 dark:text-white-light">
            Manage Employee in the Organisation
          </p>
        </div>

        <div className="flex gap-2">


          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition-colors flex items-center gap-2"
          >
            <Download size={20} />
            Download Template
          </button>

          <button
            type="button"
            onClick={handleBulkImportClick}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            <Upload size={20} />
            Bulk Import
          </button>

          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Employee
          </button>

          <input
            type="text"
            placeholder="Search..."
            className="px-3 py-2 border rounded-lg focus:ring focus:ring-purple-300 text-black dark:text-white-light dark:bg-black"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden dark:text-white-light dark:bg-black">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registration Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gender
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Designation / Department
                </th>
                {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Designation
                </th> */}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Block Name
                </th> */}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentItems?.map((stu) => (
                <tr
                  key={stu.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-white-light dark:bg-black"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <img
                        src={stu.image ? stu.image : noImage}
                        alt="Profile"
                        className="w-24 h-24 rounded-lg object-cover border-2 border-gray-300 shadow-lg"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {/* <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {block.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      </div> */}
                      <div className="">
                        <div className="text-sm font-medium text-gray-900 dark:text-white-light">
                          {stu.name}
                        </div>
                        {/* <div className="text-sm text-gray-500">{user.email}</div> */}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {stu.register_number}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{stu.gender}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm text-blue-500">{stu?.category?.name}</p>
                    <p className="text-sm text-violet-500">{stu?.department?.name}</p>
                    <p className="text-sm text-purple-500">{stu?.designation?.name}</p>
                  </td>


                  {/* <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {stu?.department?.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {stu?.designation?.name}
                    </div>
                  </td> */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm flex items-center">
                      <label className="w-12 h-6 relative block">
                        <input
                          type="checkbox"
                          className="custom_switch absolute w-full h-full opacity-0 z-10 cursor-pointer peer"
                          checked={!!stu.is_active}
                          onChange={async (
                            e: React.ChangeEvent<HTMLInputElement>
                          ) => {
                            const updatedStatus = e.target.checked ? 1 : 0;

                            // Create full payload for this row, updating only status
                            const payload = {
                              ...stu,
                              is_active: updatedStatus,
                            };

                            // Optionally update local formData if needed
                            setFormData(payload);

                            // Call API to update the full NVR data
                            await updateCameraStatus(payload);
                          }}
                        />

                        <span
                          className="bg-[#ebedf2] 
                                           block h-full rounded-full 
                                           border-2 border-blue-300
                                           peer-checked:bg-blue-600 
                                           peer-checked:border-blue-600
                                           before:absolute before:left-1 
                                           before:bg-white before:peer-checked:bg-white 
                                           before:bottom-1 before:w-4 before:h-4 
                                           before:rounded-full peer-checked:before:left-7 
                                           before:transition-all before:duration-300"
                        ></span>
                      </label>

                      {/* <span className="ml-2 font-medium">
                                       {n.status == 0 ? "Inactive" : "Active"}
                                     </span> */}
                    </div>
                  </td>
                  {/* <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {section.block}
                  </td> */}
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleEdit(stu)}
                        className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1 rounded-full p-2"
                      >
                        <Edit size={20} className="!text-white" />
                      </button>
                      <button
                        onClick={() => handleDelete(stu)}
                        className="bg-red-600 hover:bg-red-700 flex items-center gap-1 rounded-full p-2"
                      >
                        <Trash2 size={20} className="!text-white" />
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
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === 1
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
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === 1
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
                      className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === pageNum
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
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === totalPages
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
                  className={`flex justify-center font-semibold px-3.5 py-2 rounded transition border-2 ${currentPage === totalPages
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-[75vw] h-[90vh] overflow-y-auto border dark:border-white-light dark:text-white-light dark:bg-black">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light dark:bg-black">
                {editingPerson ? "Edit Employee" : "Add Employee"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid xl:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employee Name <span className="text-red-500">*</span>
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
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        gender: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                    required
                  >
                    <option value="" key={0}>
                      -- Select Gender --
                    </option>
                    <option key={"Male"} value={"Male"}>
                      Male
                    </option>
                    <option key={"Female"} value={"Female"}>
                      Female
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Registration Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.register_number}
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        register_number: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={formData.mobile_number}
                    onChange={(e) => handleMobileNumberChange(e, "mobile_number")}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"

                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        email: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"

                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>

                  <select
                    value={formData.category_id}
                    onChange={async (e) => {
                      const selectedId = e.target.value;

                      // Update form state
                      setFormData((prev) => ({
                        ...prev,
                        category_id: selectedId,
                      }));

                      // Call API with selected ID
                      if (selectedId !== "0") {
                        await fetchCategoryById(selectedId);
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                    required
                  >
                    <option value="0">-- Select Category --</option>

                    {category.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.department_id}
                    onChange={async (e) => {
                      const selectedId = e.target.value;

                      // Update form state
                      setFormData((prev) => ({
                        ...prev,
                        department_id: selectedId,
                      }));

                      // Call API with selected ID
                      if (selectedId !== "0") {
                        await fetchDepartmentById(selectedId);
                      }
                    }}
                    // onChange={(e) =>
                    //   setFormData((prevData) => ({
                    //     ...prevData,
                    //     department_id: e.target.value,
                    //   }))
                    // }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                    required
                  >
                    <option value="0">-- Select Department --</option>
                    {department.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Designation <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.designation_id}
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        designation_id: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"
                    required
                  >
                    <option value={0}>-- Select Designation --</option>
                    {designation.map((designation) => (
                      <option key={designation.id} value={designation.id}>
                        {designation.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={formData.contact_person_name}
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        contact_person_name: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"

                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Person Number
                  </label>
                  <input
                    type="text"
                    value={formData.contact_person_number}
                    onChange={(e) => handleMobileNumberChange(e, "contact_person_number")}
                    // onChange={(e) =>
                    //   setFormData((prevData) => ({
                    //     ...prevData,
                    //     contact_person_number: e.target.value,
                    //   }))
                    // }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-white-light dark:bg-black"

                  />
                </div>

                <div className="relative  w-full border-2 border-blue-500 rounded-md p-3 flex items-center justify-evenly w-full">
                  <label
                    htmlFor="profile_image"
                    className="required-label text-center m-0 dark:text-white-light"
                  >
                    Image
                  </label>

                  <div className="text-center">
                    <input
                      id="profile_image"
                      type="file"
                      accept=".jpeg, .jpg, .png"
                      className="hidden"
                      // required
                      onChange={(event) =>
                        handleFileChange(event, "profile_image")
                      }
                    />
                    <label
                      htmlFor="profile_image"
                      className="cursor-pointer m-0 inline-block py-2 px-4 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-600"
                    >
                      Choose File
                    </label>
                    <br />
                    {/* <span className="text-danger">
                    {userValidation["profile_image"]}
                  </span> */}
                  </div>

                  <div className="relative flex justify-center">
                    <img
                      src={formData.image ? formData.image : noImage}
                      alt="Profile"
                      className="w-12 h-12 rounded-full object-cover border-2 border-blue-500 shadow-lg"
                    />

                    {formData.image && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev: any) => ({
                            ...prev,
                            image: null,
                          }))
                        }
                        className="absolute top-0 left-[100%] bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-md hover:bg-red-600"
                      >
                        <IconX />
                      </button>
                    )}
                  </div>
                </div>
                {editingPerson && (
                  <div className="flex items-center gap-3">
                    <label className="block text-sm font-medium text-gray-700">
                      Status
                    </label>
                    <label className="w-12 h-6 relative block">
                      <input
                        type="checkbox"
                        className="custom_switch absolute w-full h-full opacity-0 z-10 cursor-pointer peer"
                        id="custom_switch_checkbox1"
                        checked={!!formData.is_active}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prevData) => ({
                            ...prevData,
                            is_active: e.target.checked ? 1 : 0,
                          }))
                        }
                      />

                      <span
                        className="bg-[#ebedf2] 
                                       block h-full rounded-full 
                                       border-2 border-blue-300
                                       peer-checked:bg-blue-600 
                                       peer-checked:border-blue-600
                                       before:absolute before:left-1 
                                       before:bg-white before:peer-checked:bg-white 
                                       before:bottom-1 before:w-4 before:h-4 
                                       before:rounded-full peer-checked:before:left-7 
                                       before:transition-all before:duration-300"
                      ></span>
                    </label>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
                  {editingPerson ? "Update" : "Create"} Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md border dark:border-white-light dark:text-white-light dark:bg-black shadow-xl overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex items-center gap-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/40 p-2.5 rounded-full">
                <Upload size={20} className="text-indigo-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white-light">
                  Bulk Import Employees
                </h3>
                <p className="text-xs text-gray-500 dark:text-white-light">
                  Upload an .xlsx file to add employees in bulk
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div
                onClick={() => !importing && bulkFileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${importing
                  ? "cursor-not-allowed opacity-60 border-gray-200"
                  : "cursor-pointer border-gray-300 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-gray-800"
                  }`}
              >
                {bulkFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full">
                      <Save size={22} className="text-green-600" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-800 dark:text-white-light break-all">
                        {bulkFile.name}
                      </span>
                      <button
                        type="button"
                        disabled={importing}
                        onClick={(e) => {
                          e.stopPropagation();
                          setBulkFile(null);
                        }}
                        className="text-red-500 hover:text-red-700 disabled:opacity-50"
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                    <span className="text-xs text-gray-400">
                      Click to choose a different file
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="bg-indigo-100 dark:bg-indigo-900/40 p-3 rounded-full">
                      <Upload size={22} className="text-indigo-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-700 dark:text-white-light">
                      Click to choose an xlsx file
                    </p>
                    <p className="text-xs text-gray-400">
                      Supports .xlsx and .xls
                    </p>
                  </div>
                )}

                <input
                  ref={bulkFileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleBulkFileSelect}
                  disabled={importing}
                  className="hidden"
                />
              </div>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="w-full flex items-center justify-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium py-2 rounded-lg border border-indigo-200 hover:bg-indigo-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Download size={16} />
                Download the template first
              </button>
            </div>

            <div className="flex justify-end gap-3 p-6 pt-0">
              <button
                type="button"
                onClick={() => {
                  setShowBulkImportModal(false);
                  setBulkFile(null);
                }}
                disabled={importing}
                className="px-4 py-2 text-gray-200 bg-black hover:bg-black rounded-lg transition-colors flex gap-2 items-center border dark:border-white-light disabled:opacity-60"
              >
                <XCircle />
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkUpload}
                disabled={importing || !bulkFile}
                className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors flex gap-2 items-center disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Upload size={18} />
                {importing ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Persons;