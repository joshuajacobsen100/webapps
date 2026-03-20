// ================================================================================
// API Setup
// ================================================================================

const filemanagerBaseUrl = "https://localhost:7191/";

async function GetAPI(url){
  const response = await fetch(url,
    {
    method: "GET"
    });
  try {
    return await response.json();
  } catch (ex) {
    return {};
  }
}

async function PostAPI(url,body){
  const response = await fetch(url,
    {
    method: "POST",
    body: JSON.stringify(body),
    headers: {'Content-Type': 'application/json'}
    });
  try {
    return await response.json();
  } catch (ex) {
    return {};
  }
}

async function PostFileAPI(url,kvpairs,filecontrol) {
  var data = new FormData()
  if (filecontrol.files && filecontrol.files.length > 0) {
    data.append('files', filecontrol.files[0])
  }
  for(var i = 0; i < kvpairs.length; i++) {
    data.append(kvpairs[i].key, kvpairs[i].value)
  }
  var response = await fetch(url, {
    method: 'POST',
    body: data,
    //headers: {'Content-Type': 'multipart/form-data'}
  });
  try {
    return await response.json();
  } catch (ex) {
    return {};
  }
}

// ================================================================================
// Data Structures: Classes/ Interfaces / Models from API
// ================================================================================

function ArrayOf(input,objType) {
    var output = new Array();
    for(var i=0; i<input.length; i++){
        output.push(Object.assign(input[i],objType));
    }
    return output;
}
class filemgr_volume {
    guid;
    name;
    size_display;
    root_guid;
    root_directory;
}
class filemgr_contents {
    directories;
    files;
}
class filemgr_directory {
    guid;
    parent;
    name;
    size_display;
    indentation = 0;
    contents = new filemgr_contents();
}
class filemgr_file {
    guid;
    name;
    size_display;
    create;
    update;
}

var allVolumes;
allVolumes = new Map();
var allDirectories;
allDirectories = new Map();
var currentVolume;
var currentDirectory;

function FileMgrResetLocalCache() {
  allVolumes = new Map();
  allDirectories = new Map();
}

async function FileMgrGetVolume(guid) {
  var volume;
  if(allVolumes.has(guid)) {
    volume = allVolumes.get(guid);
  } else {
    volume = await FileMgrReadVolume(guid);
  }
  return volume;
}

async function FileMgrGetDirectory(guid) {
  var directory;
  if(allDirectories.has(guid)) {
    directory = allDirectories.get(guid);
  } else {
    directory = await FileMgrReadDirectory(guid);
    //FileMgrError("directory not loaded"); return;
  }
  return directory;
}

async function FileMgrGetContents(guid) {
  var directory;
  //console.write(allDirectories);
  if (allDirectories.has(guid)) {
    directory = allDirectories.get(guid);
  } else {
    directory = await FileMgrReadDirectory(guid);
  }
  if (directory == null) { FileMgrError("directory not found"); return; }

  var root_contents;
  if (directory.contents == null || 
    directory.contents.directories == null || 
    directory.contents.files == null) {
    await FileMgrReadContents(directory.guid);
  }
  if (directory.contents == null || 
    directory.contents.directories == null || 
    directory.contents.files == null) {
    FileMgrError("directory contents could not be read"); return;
  }

  return directory.contents;
}

// ================================================================================
// API Calls
// ================================================================================
async function FileMgrReadVolumes() {
  const url = filemanagerBaseUrl + "File/volumes";
  var response = await fetch(url);
  response = await response.json();
  for(var i = 0; i < response.length; i++) {
    allVolumes.set(response[i].guid, response[i]);
  }
  FileMgrDrawVolumes(allVolumes);
  var firstKey = Array.from(allVolumes.keys())[0];
  //var firstVolume = allVolumes.get(firstKey);
  FileMgrExpandVolume(firstKey);
  return allVolumes;
}
async function FileMgrReadVolume(guid) {
  const response = await GetAPI(filemanagerBaseUrl + "File/volume?guid=" + guid);
  if(allVolumes.has(guid)) {
    allVolumes.get(guid) = response;
  } else {
    allVolumes.set(guid, response);
  }
  return response;
}
async function FileMgrReadDirectory(guid) {
  const response = await GetAPI(filemanagerBaseUrl + "File/directory?guid=" + guid);
  if(allDirectories.has(guid)) {
    var indentation = allDirectories.get(guid).indentation;
    allDirectories.set(guid, response);
    allDirectories.get(guid).indentation = indentation;
  } else {
    response.indentation = 0;
    allDirectories.set(guid, response);
  }
  return response;
}
async function FileMgrReadContents(guid) {
  const url = filemanagerBaseUrl + "File/directory_content?guid=" + guid;
  var response = await fetch(url);
  response = await response.json();
  response = Object.assign(response, filemgr_contents);
  for (var i = 0; i < response.directories.length; i++) {
    if (!allDirectories.has(response.directories[i].guid))
      allDirectories.set(response.directories[i].guid, response.directories[i]);
    response.directories[i].indentation = allDirectories.get(guid).indentation + 1;
  }
  allDirectories.get(guid).contents = response;
  return response;
}
function FileMgrOpenFileNewTab(FileId) {
  const url = filemanagerBaseUrl + "File/download?guid=" + FileId;
  window.open(url,"_new");
}

async function FileMgrResetServerCache() {
  const response = await GetAPI(filemanagerBaseUrl + "File/cache_reset");
}
async function FileMgrAddFolder(folder_name, parent_guid) {
    var body = {"name": folder_name, "parent_guid": parent_guid};
    const response = await PostAPI(filemanagerBaseUrl + "File/directory", body);
}
async function FileMgrAddFile(file_control, parent_guid) {
  var kvpairs = [{key:"directory_guid",value:parent_guid}];
  await PostFileAPI(filemanagerBaseUrl + "File/upload",kvpairs,file_control)
}

// ================================================================================
// Render Functions
// ================================================================================
async function FileMgrDrawVolumes() {
  var volumes;
  volumes = document.getElementById("FileMgrVolumes");

  var listing = "";
  var volume_guids;
  volume_guids = Array.from(allVolumes.keys());
  for(var i=0; i < volume_guids.length; i++) {
    listing += await FileMgrDrawVolume(volume_guids[i]);
  }
  volumes.innerHTML = listing;
}
async function FileMgrDrawVolume(guid) {
  var volume = await FileMgrGetVolume(guid);
  var output = "";
  output += "<div class=\"FileMgrFolder\">\r\n";
  output += "<a href=\"javascript:FileMgrExpandVolume('" + volume.guid + "');\">";
  output += FileMgrDrawIndentation(1) + volume.name + "</a>\r\n";
  output += "</div>\r\n";
  return output;
}

async  function FileMgrDrawVolumeDirectories(guid) {
  var volume;
  if (allVolumes.has(guid)) {
    volume = allVolumes.get(guid);
  } else {
    volume = await FileMgrReadVolume(guid);
  }
  if (volume == null) { FileMgrError("volume not found"); return; }
  currentVolume = volume;
  //var root_directory;
  //root_directory = getDirectory(volume.root_guid);
  //if (root_directory == null) { FileMgrError("root directory not found"); return; }

  await FileMgrDrawDirectories("root")
}

async function FileMgrDrawDirectories(guid) {
  var container;
  if (guid == "root" || guid == currentVolume.root_guid) {
    container = document.getElementById("FileMgrDirectories")
    guid = currentVolume.root_guid;
  } else {
    container = document.getElementById(guid)
  }

  var parent_directory;
  parent_directory = await FileMgrGetDirectory(guid);

  var contents;
  contents = await FileMgrGetContents(guid);

  var listing = "";
  for(var i=0; i<contents.directories.length; i++) {
    var directory;
    directory = contents.directories[i];
    directory.indentation = parent_directory.indentation + 1;
    listing += await FileMgrDrawDirectory(contents.directories[i].guid);
  }
  container.innerHTML = listing;
}
function FileMgrDrawVolumeName(name) {
  var FileMgrCurrentVolume = document.getElementById("FileMgrCurrentVolume");
  FileMgrCurrentVolume.innerHTML = "<h1>" + name + "</h1>";
}
async function FileMgrDrawDirectory(guid) {
  var directory;
  directory = await FileMgrGetDirectory(guid);
  var output = "";
  output += "<div class=\"FileMgrFolder\">\r\n";
  //output += "<span>";
  //output += "<img class=\"icon_sm\" src=\"./assets/img/icon_expand_down.svg\" /></a>\r\n";
  //output += "</span>";
  output += "<a href=\"javascript:FileMgrExpandDirectory('" + directory.guid + "');\">";
  output += FileMgrDrawIndentation(directory.indentation) + directory.name + "</a></div>\r\n";
  output += "<span id=\"" + directory.guid + "\">\r\n";
  output += "</span>\r\n";
  return output;
}
function FileMgrDrawIndentation(count) {
  var output = "";
  for(var i = 0; i < count; i++) {
    output += "&nbsp;&nbsp; ";
  }
  return output;
}
async function FileMgrDrawFileList(guid) {
  var directory = await FileMgrGetDirectory(guid);
  await FileMgrDrawPath(directory);
  var container;
  container = document.getElementById("FileMgrListing");
  var output = "";
  output += FileMgrDrawFileListParent(directory);
  for(var i=0; i < directory.contents.directories.length; i++) {
    output += FileMgrDrawFileListDirectory(directory.contents.directories[i]);
  }
  for(var i=0; i < directory.contents.files.length; i++) {
    output += FileMgrDrawFileListFile(directory.contents.files[i]);
  }
  container.innerHTML = output;
}
async function FileMgrDrawPath(objDirectory) {
  var FileMgrPathContent = document.getElementById("FileMgrPathContent");
  var output = "";
  while (objDirectory.guid != currentVolume.root_guid) {
    output = "<a href=\"javascript:FileMgrExpandDirectory('" + objDirectory.guid + "');\">" + objDirectory.name + "</a> / " + output;
    objDirectory = await FileMgrGetDirectory(objDirectory.parent);
  }
  output = "<a href=\"javascript:FileMgrExpandDirectory('" + objDirectory.guid + "');\">/</a> " + output;
  FileMgrPathContent.innerHTML = output;
}
function FileMgrDrawFileListParent(objDirectory) {
  var output = "";
  if (objDirectory && objDirectory.parent &&  objDirectory.parent != "0" ) {
    output += "<tr>";
    output += "  <td colspan=\"4\">";
    output += "    <a href=\"javascript:FileMgrExpandDirectory('" + objDirectory.parent + "');\">..</a>";
    output += "  </td>";
    output += "</tr>";    
  }
  return output;
}
function FileMgrDrawFileListDirectory(objDirectory) {
  var output = "";
  output += "<tr>";
  output += "  <td>";
  output += "    <a href=\"javascript:FileMgrExpandDirectory('" + objDirectory.guid + "');\">" + objDirectory.name + "</a>";
  output += "  </td>";
  output += "  <td colspan=\"3\">Directory</td>";
  output += "</tr>";
  return output;
}
function FileMgrDrawFileListFile(objFile) {
  var output = "";
  output += "<tr>";
  output += "  <td>";
  output += "    <a href=\"javascript:FileMgrOpenFile('" + objFile.guid + "');\">" + objFile.name + "</a>";
  output += "  </td>";
  output += "  <td>";
  output += "    " + objFile.size_display;
  output += "  </td>";
  output += "  <td>" + objFile.create + "</td>";
  output += "  <td>" + objFile.update + "</td>";
  output += "</tr>";
  return output;
}

// ================================================================================
// Interaction Functions
// ================================================================================
async function FileMgrRefresh() {
  await FileMgrResetServerCache();
  FileMgrResetLocalCache();
  FileMgrReadVolumes();
}
async function FileMgrExpandVolume(guid) {
  currentVolume = await FileMgrGetVolume(guid);
  FileMgrDrawVolumeName(currentVolume.name);
  currentDirectory = await FileMgrGetDirectory(currentVolume.root_guid);
  await FileMgrDrawVolumeDirectories(guid);
  await FileMgrDrawFileList(currentVolume.root_guid);
}

async function FileMgrExpandDirectory(guid) {
  currentDirectory = await FileMgrGetDirectory(guid);
  await FileMgrDrawDirectories(guid);
  await FileMgrDrawFileList(guid);
}
function FileMgrOpenFile(FileId){
  FileMgrOpenFileNewTab(FileId);
}
function FileMgrError(message) {
  alert(message);
}
function FileMgrAddFolderModal() {
  var FileMgrAddFolderModal = document.getElementById("FileMgrAddFolderModal");
  FileMgrAddFolderModal.style.display = "block";
}
function FileMgrAddFolderCancel() {
  var FileMgrAddFolderModal = document.getElementById("FileMgrAddFolderModal");
  FileMgrAddFolderModal.style.display = "none";
}
async function FileMgrAddFolderSubmit() {
  var folder_name_control = document.getElementById("FileMgrAddFolderTextbox");
  var folder_name = folder_name_control.value;
  folder_name_control.value = "";
  await FileMgrAddFolder(folder_name, currentDirectory.guid);
  currentDirectory.contents = null;
  await FileMgrResetServerCache()
  await FileMgrDrawDirectories(currentDirectory.guid);
  await FileMgrDrawFileList(currentDirectory.guid);
  FileMgrAddFolderCancel();
}
function FileMgrAddFileModal() {
  var FileMgrAddFileModal = document.getElementById("FileMgrAddFileModal");
  FileMgrAddFileModal.style.display = "block";
}
function FileMgrAddFileCancel() {
  var FileMgrAddFileModal = document.getElementById("FileMgrAddFileModal");
  FileMgrAddFileModal.style.display = "none";
}
async function FileMgrAddFileSubmit() {
  var file_control = document.getElementById("FileMgrAddFileControl");
  await FileMgrAddFile(file_control, currentDirectory.guid);
  currentDirectory.contents = null;
  await FileMgrResetServerCache()
  await FileMgrDrawDirectories(currentDirectory.guid);
  await FileMgrDrawFileList(currentDirectory.guid);
  FileMgrAddFileCancel();
}
function FileMgrEditPermissionsModal() {
  var FileMgrEditPermissionsModal = document.getElementById("FileMgrEditPermissionsModal");
  FileMgrEditPermissionsModal.style.display = "block";
}
function FileMgrEditPermissionsCancel() {
  var FileMgrEditPermissionsModal = document.getElementById("FileMgrEditPermissionsModal");
  FileMgrEditPermissionsModal.style.display = "none";
}
async function FileMgrEditPermissionsSubmit() {
  FileMgrEditPermissionsCancel();
}

FileMgrReadVolumes();


