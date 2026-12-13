<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
function reply(int $code, array $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_SLASHES); exit; }
function fail(int $code, string $message): void { reply($code, ['error'=>$message]); }
const MAX_BYTES = 33554432;
const DEFAULT_QUOTA = 1073741824;
const DEFAULT_COUNT = 2000;
const RESERVE_BYTES = 67108864;
umask(0077);
$configPath = getenv('OCRE_CAMERA_CONFIG') ?: dirname(__DIR__, 3).'/ocre-camera-private/config.json';
$config = is_readable($configPath) ? json_decode((string)file_get_contents($configPath), true) : null;
if (!is_array($config) || !isset($config['token_sha256'], $config['storage_dir']) || !is_string($config['token_sha256']) || !preg_match('/^[a-f0-9]{64}$/D',$config['token_sha256']) || !is_string($config['storage_dir'])) fail(503,'not_configured');
$token = $_SERVER['HTTP_X_OCRE_TOKEN'] ?? '';
if (!is_string($token) || strlen($token)<32 || strlen($token)>256 || !hash_equals($config['token_sha256'], hash('sha256',$token))) fail(401,'unauthorized');
$root = realpath($config['storage_dir']);
$docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
$public = realpath(dirname(__DIR__));
if ($root===false || $docroot===false || $public===false || $root===$docroot || strpos($root,$docroot.DIRECTORY_SEPARATOR)===0 || $root===$public || strpos($root,$public.DIRECTORY_SEPARATOR)===0 || !is_dir($root) || !is_writable($root)) fail(503,'storage_not_ready');
$quota=$config['quota_bytes']??DEFAULT_QUOTA; $maxCount=$config['max_captures']??DEFAULT_COUNT;
if (!is_int($quota)||$quota<1||!is_int($maxCount)||$maxCount<1) fail(503,'invalid_quota');
$verb=$_SERVER['REQUEST_METHOD']??'';
if ($verb==='GET') reply(200,['status'=>'ready','max_bytes'=>MAX_BYTES]);
if ($verb!=='POST') fail(405,'method');
$id=$_SERVER['HTTP_X_CAPTURE_ID']??''; $hash=$_SERVER['HTTP_X_SHA256']??'';
if (!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D',$id) || !preg_match('/^[a-f0-9]{64}$/D',$hash)) fail(400,'invalid_identity');
if (($_SERVER['CONTENT_TYPE']??'')!=='image/jpeg') fail(415,'jpeg_required');
$declared=(int)($_SERVER['CONTENT_LENGTH']??0);
if ($declared<1 || $declared>MAX_BYTES) fail(413,'invalid_size');
$body=file_get_contents('php://input',false,null,0,MAX_BYTES+1);
if ($body===false || strlen($body)!==$declared || strlen($body)>MAX_BYTES) fail(400,'incomplete_body');
if (!hash_equals($hash,hash('sha256',$body))) fail(422,'hash_mismatch');
$info=@getimagesizefromstring($body);
if ($info===false || $info[2]!==IMAGETYPE_JPEG || substr($body,-2)!=="\xff\xd9") fail(415,'invalid_jpeg');
$method=$_SERVER['HTTP_X_CAPTURE_METHOD']??'';
if (!in_array($method,['takePhoto','preview-jpeg','import-jpeg'],true)) fail(400,'invalid_method');
$batch=$_SERVER['HTTP_X_IMPORT_BATCH']??'';
if ($method==='import-jpeg' ? !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D',$batch) : $batch!=='') fail(400,'invalid_import_batch');
$at=$_SERVER['HTTP_X_CAPTURED_AT']??'';
if (!preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/D',$at)) fail(400,'invalid_capture_time');
$lock=fopen($root.'/.receiver.lock','c');
if ($lock===false || !flock($lock,LOCK_EX)) fail(503,'lock_failed');
$target=$root.'/'.$id.'.jpg'; $meta=$root.'/'.$id.'.json';
function atomicWrite(string $root,string $target,string $data): bool {
 $tmp=tempnam($root,'.incoming-'); if ($tmp===false)return false;
 $f=fopen($tmp,'wb'); if($f===false){@unlink($tmp);return false;}
 $ok=fwrite($f,$data)===strlen($data) && fflush($f);
 if ($ok && function_exists('fsync')) $ok=fsync($f);
 fclose($f); if(!$ok || !rename($tmp,$target)){@unlink($tmp);return false;} return true;
}
$exists=is_file($target);
if ($exists && (!hash_equals($hash,(string)hash_file('sha256',$target)) || filesize($target)!==strlen($body))) fail(409,'id_conflict');
if (!$exists) {
 $total=0; $count=0;
 foreach (new DirectoryIterator($root) as $entry) {
  if ($entry->isDot() || !$entry->isFile()) continue;
  $total+=$entry->getSize();
  if (substr($entry->getFilename(),-4)==='.jpg') $count++;
 }
 $free=disk_free_space($root);
 if ($count >= $maxCount || $total+strlen($body)+4096 > $quota || $free===false || $free < strlen($body)+RESERVE_BYTES) fail(507,'quota_or_capacity');
 if (!atomicWrite($root,$target,$body)) fail(507,'storage_failed');
}
if (!is_file($meta)) {
 $record=json_encode(['id'=>$id,'sha256'=>$hash,'bytes'=>strlen($body),'width'=>$info[0],'height'=>$info[1],'capture_method'=>$method,'captured_at'=>$method==='import-jpeg'?null:$at,'imported_at'=>$method==='import-jpeg'?$at:null,'import_batch_id'=>$method==='import-jpeg'?$batch:null,'received_at'=>gmdate('c')],JSON_UNESCAPED_SLASHES);
 if ($record===false || !atomicWrite($root,$meta,$record)) fail(507,'metadata_failed');
}
$stored=json_decode((string)file_get_contents($meta),true);
if (!is_array($stored) || ($stored['sha256']??null)!==$hash || ($stored['id']??null)!==$id || ($stored['bytes']??null)!==strlen($body) || ($stored['capture_method']??null)!==$method || ($stored['import_batch_id']??null)!==($method==='import-jpeg'?$batch:null)) fail(409,'metadata_conflict');
if (!hash_equals($hash,(string)hash_file('sha256',$target))) fail(507,'verification_failed');
flock($lock,LOCK_UN);fclose($lock);
reply($exists?200:201,['status'=>'stored','id'=>$id,'sha256'=>$hash,'bytes'=>strlen($body)]);
